import {format, formatDistanceToNow, isValid, parseISO} from 'date-fns';
import type {DateFormatPreference, UnitSystem} from '@/types/preferences';

export const EMPTY_PLACEHOLDER = '—';

export function formatNumber(
  value: number | null | undefined,
  options?: Intl.NumberFormatOptions,
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return EMPTY_PLACEHOLDER;
  }
  return new Intl.NumberFormat(undefined, options).format(value);
}

export function formatCompactNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return EMPTY_PLACEHOLDER;
  }
  return new Intl.NumberFormat(undefined, {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value);
}

export function formatCoordinate(
  value: number | null | undefined,
  axis: 'lat' | 'lng',
  decimals = 3,
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return EMPTY_PLACEHOLDER;
  }
  const direction =
    axis === 'lat' ? (value >= 0 ? 'N' : 'S') : value >= 0 ? 'E' : 'W';
  return `${Math.abs(value).toFixed(decimals)}° ${direction}`;
}

export function formatDistance(
  kilometers: number | null | undefined,
  units: UnitSystem = 'metric',
): string {
  if (kilometers === null || kilometers === undefined || !Number.isFinite(kilometers)) {
    return EMPTY_PLACEHOLDER;
  }
  if (units === 'imperial') {
    const miles = kilometers * 0.621371;
    return `${formatNumber(miles, {maximumFractionDigits: 1})} mi`;
  }
  return `${formatNumber(kilometers, {maximumFractionDigits: 1})} km`;
}

export function formatDateValue(
  input: string | Date | null | undefined,
  preference: DateFormatPreference = 'medium',
): string {
  if (!input) {
    return EMPTY_PLACEHOLDER;
  }
  const date = typeof input === 'string' ? parseISO(input) : input;
  if (!isValid(date)) {
    return EMPTY_PLACEHOLDER;
  }
  if (preference === 'iso') {
    return format(date, 'yyyy-MM-dd HH:mm');
  }
  if (preference === 'relative') {
    return formatDistanceToNow(date, {addSuffix: true});
  }
  return format(date, 'MMM d, yyyy');
}
