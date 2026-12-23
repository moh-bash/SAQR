export function parseUtcOffsetMinutes(tzLabel: string | undefined | null): number | null {
  if (!tzLabel) return null;
  const trimmed = tzLabel.trim();
  if (/^UTC$/i.test(trimmed) || /^GMT$/i.test(trimmed)) return 0;
  const match = trimmed.match(/(?:UTC|GMT)([+-])(\d{1,2})(?::?(\d{2}))?/i);
  if (!match) return null;
  const sign = match[1] === '-' ? -1 : 1;
  const hours = Number(match[2]);
  const minutes = Number(match[3] ?? '0');
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null;
  return sign * (hours * 60 + minutes);
}

export function getBrowserUtcOffsetMinutes(date: Date = new Date()): number {
  // getTimezoneOffset returns (UTC - local) in minutes, so invert sign for (local - UTC)
  return -date.getTimezoneOffset();
}

export function formatUtcOffsetLabel(offsetMinutes: number): string {
  const sign = offsetMinutes >= 0 ? '+' : '-';
  const abs = Math.abs(offsetMinutes);
  const hh = String(Math.floor(abs / 60)).padStart(2, '0');
  const mm = String(abs % 60).padStart(2, '0');
  return `UTC${sign}${hh}:${mm}`;
}

export function formatClockAtOffset(
  date: Date,
  offsetMinutes: number,
  isRtl: boolean,
  options?: {hour24?: boolean; includeDayDiffFrom?: number},
): string {
  const shifted = new Date(date.getTime() + offsetMinutes * 60_000);
  const h24 = shifted.getUTCHours();
  const m = String(shifted.getUTCMinutes()).padStart(2, '0');

  let base: string;
  if (options?.hour24) {
    base = `${String(h24).padStart(2, '0')}:${m}`;
  } else {
    const h12 = h24 % 12 || 12;
    base = `${h12}:${m} ${h24 >= 12 ? (isRtl ? 'م' : 'PM') : isRtl ? 'ص' : 'AM'}`;
  }

  if (typeof options?.includeDayDiffFrom === 'number') {
    const refShifted = new Date(date.getTime() + options.includeDayDiffFrom * 60_000);
    const dayKeyTarget = Date.UTC(
      shifted.getUTCFullYear(),
      shifted.getUTCMonth(),
      shifted.getUTCDate(),
    );
    const dayKeyRef = Date.UTC(
      refShifted.getUTCFullYear(),
      refShifted.getUTCMonth(),
      refShifted.getUTCDate(),
    );
    const dayDelta = Math.round((dayKeyTarget - dayKeyRef) / 86_400_000);
    if (dayDelta > 0) return `${base} (+1)`;
    if (dayDelta < 0) return `${base} (-1)`;
  }

  return base;
}

export function formatTimeDifferenceLabel(
  targetOffsetMinutes: number,
  referenceOffsetMinutes: number,
  isRtl: boolean,
): string {
  const diff = targetOffsetMinutes - referenceOffsetMinutes;
  if (diff === 0) return isRtl ? 'نفس التوقيت' : 'Same time';
  const sign = diff > 0 ? '+' : '-';
  const abs = Math.abs(diff);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  const duration =
    m === 0 ? `${h}` : `${h}:${String(m).padStart(2, '0')}`;
  if (isRtl) {
    const direction = diff > 0 ? 'متقدم' : 'متأخر';
    return `${direction} (${sign}${duration} س)`;
  }
  return `${sign}${duration}h ${diff > 0 ? 'ahead' : 'behind'}`;
}
