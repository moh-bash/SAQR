import {Bell, X} from 'lucide-react';
import {useEffect, useRef, useState} from 'react';
import {computeCityPrayerTimes, type ComputedPrayerTimes} from '@/services/adapters/prayer.adapter';
import {useFavoritesStore} from '@/store/useFavoritesStore';
import {PRAYER_AUTO_EXPIRE_MS, useNotificationsStore} from '@/store/useNotificationsStore';
import type {LanguageMode} from '@/types/preferences';

const PRAYER_NAMES_AR: Record<ComputedPrayerTimes['nextPrayer'], string> = {
  fajr: 'الفجر',
  sunrise: 'الشروق',
  dhuhr: 'الظهر',
  asr: 'العصر',
  maghrib: 'المغرب',
  isha: 'العشاء',
};

const PRAYER_NAMES_EN: Record<ComputedPrayerTimes['nextPrayer'], string> = {
  fajr: 'Fajr',
  sunrise: 'Sunrise',
  dhuhr: 'Dhuhr',
  asr: 'Asr',
  maghrib: 'Maghrib',
  isha: 'Isha',
};

/**
 * Plays a gentle, non-intrusive harmonic sine chime via the browser Web Audio API.
 * Zero external audio assets needed.
 */
export function playGentlePrayerChime(): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99]; // soft C5 - E5 - G5 chime

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.24);

      gain.gain.setValueAtTime(0.0001, now + idx * 0.24);
      gain.gain.exponentialRampToValueAtTime(0.06, now + idx * 0.24 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.24 + 0.9);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.24);
      osc.stop(now + idx * 0.24 + 0.95);
    });

    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 2200);
  } catch {
    // Autoplay policy or unsupported Web Audio
  }
}

interface ActiveToast {
  id: string;
  cityLabel: string;
  prayerLabel: string;
  minutesRemaining: number;
  timeStr: string;
}

export function PrayerReminderWatcher({language}: {language: LanguageMode}) {
  const isRtl = language === 'ar';
  const favoriteCities = useFavoritesStore((s) => s.favoriteCities);
  const prayerReminder = useFavoritesStore((s) => s.prayerReminder);
  const pushNotification = useNotificationsStore((s) => s.pushNotification);
  const firedKeysRef = useRef<Set<string>>(new Set());
  const [toast, setToast] = useState<ActiveToast | null>(null);

  useEffect(() => {
    if (!prayerReminder.enabled || favoriteCities.length === 0) return;

    const check = () => {
      const now = new Date();
      const nowMs = now.getTime();
      const leadMs = Math.max(0, prayerReminder.leadMinutes) * 60_000;
      const dayKey = now.toISOString().slice(0, 10);

      for (const city of favoriteCities) {
        const pt = computeCityPrayerTimes(city.lat, city.lon, city.countryCca2, now);
        const candidates: Array<{key: ComputedPrayerTimes['nextPrayer']; time: Date}> = [
          {key: 'fajr', time: pt.fajr},
          {key: 'dhuhr', time: pt.dhuhr},
          {key: 'asr', time: pt.asr},
          {key: 'maghrib', time: pt.maghrib},
          {key: 'isha', time: pt.isha},
        ];

        for (const item of candidates) {
          const diffMs = item.time.getTime() - nowMs;
          // Trigger once when we enter [leadMs - 90s, leadMs + 10s] window (or right at Adhan if lead=0)
          const windowMin = leadMs === 0 ? -60_000 : leadMs - 90_000;
          const windowMax = leadMs + 15_000;
          if (diffMs < windowMin || diffMs > windowMax) continue;

          const dedupeKey = `${city.id}:${item.key}:${dayKey}:${prayerReminder.leadMinutes}`;
          if (firedKeysRef.current.has(dedupeKey)) continue;
          firedKeysRef.current.add(dedupeKey);

          const cityLabel = isRtl ? city.nameAr || city.nameEn : city.nameEn;
          const prayerLabel = isRtl ? PRAYER_NAMES_AR[item.key] : PRAYER_NAMES_EN[item.key];
          const minutesRemaining = Math.max(0, Math.round(diffMs / 60_000));
          const timeStr = item.time.toLocaleTimeString(isRtl ? 'ar-EG' : 'en-US', {
            hour: '2-digit',
            minute: '2-digit',
          });

          setToast({id: dedupeKey, cityLabel, prayerLabel, minutesRemaining, timeStr});

          pushNotification(
            {
              id: `prayer:${dedupeKey}`,
              kind: 'prayer',
              entityKey: `city:${city.id}`,
              title:
                minutesRemaining > 0
                  ? isRtl
                    ? `بقي ${minutesRemaining} د على صلاة ${prayerLabel}`
                    : `${minutesRemaining}m until ${prayerLabel}`
                  : isRtl
                    ? `حان موعد صلاة ${prayerLabel}`
                    : `${prayerLabel} time now`,
              detail: `${cityLabel} · ${timeStr}`,
              createdAt: nowMs,
              // Auto-remove 15 minutes after the actual prayer/Adhan time
              expiresAt: item.time.getTime() + PRAYER_AUTO_EXPIRE_MS,
              flyTo: {lat: city.lat, lon: city.lon, zoom: 7},
              countryCcn3: city.countryCcn3,
            },
            nowMs,
          );

          if (prayerReminder.soundEnabled) {
            playGentlePrayerChime();
          }

          if (
            prayerReminder.browserNotify &&
            typeof Notification !== 'undefined' &&
            Notification.permission === 'granted'
          ) {
            try {
              const body =
                minutesRemaining > 0
                  ? isRtl
                    ? `بقي ${minutesRemaining} دقيقة على صلاة ${prayerLabel} في ${cityLabel} (${timeStr})`
                    : `${minutesRemaining} min until ${prayerLabel} in ${cityLabel} (${timeStr})`
                  : isRtl
                    ? `حان الآن موعد صلاة ${prayerLabel} في ${cityLabel} (${timeStr})`
                    : `It is now ${prayerLabel} time in ${cityLabel} (${timeStr})`;
              new Notification(isRtl ? 'تذكير أوقات الصلاة — صقر' : 'Prayer Time Reminder — SAQR', {
                body,
                tag: dedupeKey,
              });
            } catch {
              // Ignore notification failures in restricted iframes
            }
          }
          break;
        }
      }
    };

    check();
    const id = window.setInterval(check, 25_000);
    return () => window.clearInterval(id);
  }, [favoriteCities, isRtl, prayerReminder.browserNotify, prayerReminder.enabled, prayerReminder.leadMinutes, prayerReminder.soundEnabled, pushNotification]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 15_000);
    return () => window.clearTimeout(t);
  }, [toast]);

  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-auto fixed end-4 top-16 z-40 flex w-[min(calc(100vw-2rem),320px)] items-start gap-2.5 rounded-xl border border-emerald-400/50 bg-card/95 p-3 shadow-xl backdrop-blur-xl"
    >
      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-400">
        <Bell className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold text-foreground">
          {toast.minutesRemaining > 0
            ? isRtl
              ? `بقي ${toast.minutesRemaining} د على صلاة ${toast.prayerLabel}`
              : `${toast.minutesRemaining}m until ${toast.prayerLabel}`
            : isRtl
              ? `حان موعد صلاة ${toast.prayerLabel}`
              : `${toast.prayerLabel} time now`}
        </p>
        <p className="mt-0.5 text-[11px] text-muted-foreground">
          {toast.cityLabel} · <span dir="ltr" className="font-mono tabular-nums">{toast.timeStr}</span>
        </p>
      </div>
      <button
        type="button"
        onClick={() => setToast(null)}
        aria-label={isRtl ? 'إغلاق التنبيه' : 'Dismiss reminder'}
        className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
