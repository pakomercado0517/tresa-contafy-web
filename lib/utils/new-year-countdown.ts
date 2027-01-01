import { APP_CALENDAR_TIMEZONE, getCalendarPartsInAppTimezone } from '@/lib/utils/app-calendar';
import type {
  NewYearClockState,
  NewYearCountdownParts,
  NewYearPhase,
  ZonedDateTimeParts,
} from '@/lib/types/new-year';

export const NEW_YEAR_TIMEZONE = APP_CALENDAR_TIMEZONE;
export const NEW_YEAR_FINAL_SECONDS = 10;
export const NEW_YEAR_BRAND_NAME = 'TresA Design';
/** Activa `/anio-nuevo` solo durante la temporada de Año Nuevo. */
export const NEW_YEAR_ROUTE_ENABLED = false;

const MS_PER_SECOND = 1000;
const MS_PER_MINUTE = 60 * MS_PER_SECOND;
const MS_PER_HOUR = 60 * MS_PER_MINUTE;
const MS_PER_DAY = 24 * MS_PER_HOUR;

function readPart(parts: Intl.DateTimeFormatPart[], type: Intl.DateTimeFormatPartTypes): number {
  const value = parts.find((part) => part.type === type)?.value;
  const parsed = value !== undefined ? Number(value) : NaN;
  if (!Number.isFinite(parsed)) {
    throw new Error(`new-year-countdown: missing ${type}`);
  }
  return parsed;
}

function getZonedParts(instantMs: number, timeZone: string): ZonedDateTimeParts {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });
  const parts = formatter.formatToParts(new Date(instantMs));
  return {
    year: readPart(parts, 'year'),
    month: readPart(parts, 'month'),
    day: readPart(parts, 'day'),
    hour: readPart(parts, 'hour'),
    minute: readPart(parts, 'minute'),
    second: readPart(parts, 'second'),
  };
}

/**
 * Instant UTC (ms) de una fecha/hora civil en la zona indicada.
 */
export function getUtcMsForZonedDateTime(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second: number,
  timeZone: string = NEW_YEAR_TIMEZONE
): number {
  const utcGuess = Date.UTC(year, month - 1, day, hour, minute, second);
  const zoned = getZonedParts(utcGuess, timeZone);
  const asUtc = Date.UTC(
    zoned.year,
    zoned.month - 1,
    zoned.day,
    zoned.hour,
    zoned.minute,
    zoned.second
  );
  return utcGuess - (asUtc - utcGuess);
}

export function getNewYearMidnightUtcMs(targetYear: number): number {
  return getUtcMsForZonedDateTime(targetYear, 1, 1, 0, 0, 0, NEW_YEAR_TIMEZONE);
}

export function splitCountdownMs(totalMs: number): NewYearCountdownParts {
  const safeMs = Math.max(0, totalMs);
  const days = Math.floor(safeMs / MS_PER_DAY);
  const hours = Math.floor((safeMs % MS_PER_DAY) / MS_PER_HOUR);
  const minutes = Math.floor((safeMs % MS_PER_HOUR) / MS_PER_MINUTE);
  const seconds = Math.floor((safeMs % MS_PER_MINUTE) / MS_PER_SECOND);
  return { days, hours, minutes, seconds, totalMs: safeMs };
}

function resolvePhase(isNewYearDay: boolean, remainingMs: number): NewYearPhase {
  if (isNewYearDay || remainingMs <= 0) {
    return 'celebration';
  }
  if (remainingMs <= NEW_YEAR_FINAL_SECONDS * MS_PER_SECOND) {
    return 'finale';
  }
  return 'countdown';
}

export function getNewYearClockState(instant: Date = new Date()): NewYearClockState {
  const { year, month, day } = getCalendarPartsInAppTimezone(instant);
  const isNewYearDay = month === 1 && day === 1;
  const targetYear = isNewYearDay ? year : year + 1;
  const remainingMs = getNewYearMidnightUtcMs(targetYear) - instant.getTime();
  const remaining = splitCountdownMs(remainingMs);

  return {
    phase: resolvePhase(isNewYearDay, remainingMs),
    remaining,
    targetYear,
  };
}

export function padCountdownUnit(value: number): string {
  return String(value).padStart(2, '0');
}
