/**
 * Timezone handling for personal tasks:
 * - Due dates represent a calendar day in the user's local timezone.
 * - When saving a date input (`YYYY-MM-DD`), we normalize to local noon (12:00:00)
 *   to avoid off-by-one day shifts across DST transitions, and compare using
 *   local day boundaries (`startOfLocalDay` / `endOfLocalDay`).
 */

export function toDate(value) {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value?.toDate === 'function') {
    const converted = value.toDate();
    return Number.isNaN(converted.getTime()) ? null : converted;
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function startOfLocalDay(date = new Date()) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0);
}

export function endOfLocalDay(date = new Date()) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);
}

export function parseDateInput(dateString) {
  if (!dateString || typeof dateString !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateString.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(year, month, day, 12, 0, 0, 0);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

export function formatDateInput(value) {
  const date = toDate(value);
  if (!date) return '';
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isSameLocalDay(a, b) {
  const dateA = toDate(a);
  const dateB = toDate(b);
  if (!dateA || !dateB) return false;
  return (
    dateA.getFullYear() === dateB.getFullYear() &&
    dateA.getMonth() === dateB.getMonth() &&
    dateA.getDate() === dateB.getDate()
  );
}

export function isToday(value, now = new Date()) {
  return isSameLocalDay(value, now);
}

export function isUpcoming(value, now = new Date()) {
  const date = toDate(value);
  if (!date) return false;
  return date.getTime() > endOfLocalDay(now).getTime();
}

export function isOverdue(value, now = new Date()) {
  const date = toDate(value);
  if (!date) return false;
  return date.getTime() < startOfLocalDay(now).getTime();
}

export function formatShortDate(value, now = new Date()) {
  const date = toDate(value);
  if (!date) return '';
  if (isToday(date, now)) return 'Today';
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  if (isSameLocalDay(date, tomorrow)) return 'Tomorrow';
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
  });
}
