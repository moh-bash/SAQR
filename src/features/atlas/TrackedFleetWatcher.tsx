import {BellRing, PlaneLanding, Ship, X} from 'lucide-react';
import {useEffect, useRef, useState} from 'react';
import distance from '@turf/distance';
import {playGentlePrayerChime} from '@/features/atlas/PrayerReminderWatcher';
import {useFavoritesStore} from '@/store/useFavoritesStore';
import {useNotificationsStore} from '@/store/useNotificationsStore';
import type {LiveAircraft, LiveVessel} from '@/types/atlas';

interface FleetAlertToast {
  id: string;
  kind: 'aircraft' | 'vessel';
  entityKey: string;
  title: string;
  detail: string;
  flyTo?: {lat: number; lon: number; zoom: number};
}

/**
 * Headless watcher that monitors pinned aircraft & vessels against live telemetry feeds.
 * Triggers a gentle chime, visual toast, and optional Browser Notification when:
 * - A pinned aircraft descends below 1,500 ft / approaches landing.
 * - A pinned aircraft or vessel enters within ~100 km of its assigned alert zone.
 */
export function TrackedFleetWatcher({
  aircraft,
  vessels,
  language,
}: {
  aircraft: LiveAircraft[];
  vessels: LiveVessel[];
  language: 'en' | 'ar';
}) {
  const isRtl = language === 'ar';
  const trackedAircraft = useFavoritesStore((s) => s.trackedAircraft);
  const trackedVessels = useFavoritesStore((s) => s.trackedVessels);
  const pushNotification = useNotificationsStore((s) => s.pushNotification);

  const [toast, setToast] = useState<FleetAlertToast | null>(null);
  const firedRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const pushAlert = (alert: FleetAlertToast) => {
      if (firedRef.current.has(alert.id)) return;
      firedRef.current.add(alert.id);
      setToast(alert);
      pushNotification({
        id: `fleet:${alert.id}`,
        kind: alert.kind,
        entityKey: alert.entityKey,
        title: alert.title,
        detail: alert.detail,
        createdAt: Date.now(),
        expiresAt: null,
        flyTo: alert.flyTo,
      });
      playGentlePrayerChime();
      if (
        typeof Notification !== 'undefined' &&
        Notification.permission === 'granted'
      ) {
        try {
          new Notification(alert.title, {body: alert.detail});
        } catch {
          // Ignore browser restrictions inside sandboxed frames
        }
      }
    };

    if (trackedAircraft.length > 0 && aircraft.length > 0) {
      const byHex = new Map(aircraft.map((a) => [a.hex.toLowerCase(), a]));
      for (const pinned of trackedAircraft) {
        const live = byHex.get(pinned.hex.toLowerCase());
        if (!live) continue;

        if (
          pinned.alertOnLanding &&
          live.altitudeFt !== null &&
          live.altitudeFt < 1500 &&
          (live.verticalRateFpm ?? 0) < -200
        ) {
          pushAlert({
            id: `ac-land-${pinned.hex}`,
            kind: 'aircraft',
            entityKey: `aircraft:${pinned.hex.toLowerCase()}`,
            title: isRtl
              ? `الطائرة ${live.callsign} تستعد للهبوط`
              : `Flight ${live.callsign} approaching landing`,
            detail: isRtl
              ? `الارتفاع الآن ${Math.round(live.altitudeFt).toLocaleString('en-US')} قدم`
              : `Altitude ${Math.round(live.altitudeFt).toLocaleString('en-US')} ft`,
            flyTo: {lat: live.lat, lon: live.lon, zoom: 8},
          });
        }

        if (
          pinned.alertZoneLat !== null &&
          pinned.alertZoneLon !== null &&
          pinned.alertZoneLabel
        ) {
          const distKm = distance(
            {type: 'Point', coordinates: [live.lon, live.lat]},
            {type: 'Point', coordinates: [pinned.alertZoneLon, pinned.alertZoneLat]},
            {units: 'kilometers'},
          );
          if (distKm <= 100) {
            pushAlert({
              id: `ac-zone-${pinned.hex}-${pinned.alertZoneLabel}`,
              kind: 'aircraft',
              entityKey: `aircraft:${pinned.hex.toLowerCase()}`,
              title: isRtl
                ? `دخلت الطائرة ${live.callsign} نطاق ${pinned.alertZoneLabel}`
                : `Flight ${live.callsign} entered ${pinned.alertZoneLabel} zone`,
              detail: isRtl
                ? `تبعد الآن ${Math.round(distKm)} كم`
                : `Now ${Math.round(distKm)} km away`,
              flyTo: {lat: live.lat, lon: live.lon, zoom: 8},
            });
          }
        }
      }
    }

    if (trackedVessels.length > 0 && vessels.length > 0) {
      const byMmsi = new Map(vessels.map((v) => [v.mmsi, v]));
      for (const pinned of trackedVessels) {
        const live = byMmsi.get(pinned.mmsi);
        if (!live) continue;
        if (
          pinned.alertZoneLat !== null &&
          pinned.alertZoneLon !== null &&
          pinned.alertZoneLabel
        ) {
          const distKm = distance(
            {type: 'Point', coordinates: [live.lon, live.lat]},
            {type: 'Point', coordinates: [pinned.alertZoneLon, pinned.alertZoneLat]},
            {units: 'kilometers'},
          );
          if (distKm <= 100) {
            pushAlert({
              id: `vs-zone-${pinned.mmsi}-${pinned.alertZoneLabel}`,
              kind: 'vessel',
              entityKey: `vessel:${pinned.mmsi}`,
              title: isRtl
                ? `اقتربت السفينة ${live.name} من ${pinned.alertZoneLabel}`
                : `Vessel ${live.name} near ${pinned.alertZoneLabel}`,
              detail: isRtl
                ? `المسافة الحالية ${Math.round(distKm)} كم`
                : `Distance ${Math.round(distKm)} km`,
              flyTo: {lat: live.lat, lon: live.lon, zoom: 8},
            });
          }
        }
      }
    }
  }, [aircraft, isRtl, pushNotification, trackedAircraft, trackedVessels, vessels]);

  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-auto fixed start-1/2 top-16 z-50 flex w-[min(calc(100vw-2rem),380px)] -translate-x-1/2 items-center gap-3 rounded-xl border border-amber-400/50 bg-card/96 px-3.5 py-2.5 shadow-2xl backdrop-blur-xl"
    >
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/20 text-amber-500">
        {toast.kind === 'aircraft' ? (
          <PlaneLanding className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Ship className="h-4 w-4" aria-hidden="true" />
        )}
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1 truncate text-xs font-semibold text-foreground">
          <BellRing className="h-3 w-3 shrink-0 text-amber-500" aria-hidden="true" />
          <span className="truncate">{toast.title}</span>
        </p>
        <p className="truncate text-[11px] text-muted-foreground">{toast.detail}</p>
      </div>
      <button
        type="button"
        onClick={() => setToast(null)}
        aria-label="Dismiss"
        className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
      >
        <X className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
