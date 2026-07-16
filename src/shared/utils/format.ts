/**
 * Formats a number (or numeric string) with commas as thousand separators.
 * Example: 50000000 -> "50,000,000"
 */
export const formatNumberWithCommas = (value: string | number | null | undefined): string => {
  if (value === null || value === undefined || value === '') return '';
  const cleanValue = typeof value === 'number' ? value.toString() : value.replace(/\D/g, '');
  if (!cleanValue) return '';
  return new Intl.NumberFormat('en-US').format(Number.parseInt(cleanValue, 10));
};

/**
 * Strips all non-digit characters from a formatted string and returns an integer.
 * Example: "50,000,000" -> 50000000
 */
export const parseNumberFromCommas = (value: string | null | undefined): number | null => {
  if (!value) return null;
  const cleanValue = value.replace(/\D/g, '');
  if (!cleanValue) return null;
  return Number.parseInt(cleanValue, 10);
};

/**
 * Safely parses a date representation from the backend.
 * Since the backend stores date-time in UTC and serializes LocalDateTime without a timezone offset (e.g. "2026-07-16T09:54:10"),
 * JS new Date() would interpret it as local time. By appending 'Z' to ISO strings that lack offsets,
 * we force JS to parse them as UTC, which then automatically formats/displays in the user's local timezone.
 */
export const parseUTCDate = (date: string | number | Date | null | undefined): Date => {
  if (!date) return new Date();
  if (date instanceof Date) return date;
  if (typeof date === 'number') return new Date(date);

  let dateStr = date.trim();

  // Check if it looks like an ISO date-time string (e.g. has 'T' or a space and time components)
  // and does not end with 'Z', '+XX:XX', '-XX:XX', 'GMT', etc.
  const hasTime = dateStr.includes('T') || (dateStr.includes(' ') && /\d{2}:\d{2}/.test(dateStr));
  const hasTimezone = /[Zz]$|GMT|[+-]\d{2}(:?\d{2})?$/.test(dateStr);

  if (hasTime && !hasTimezone) {
    if (dateStr.includes(' ') && !dateStr.includes('T')) {
      dateStr = dateStr.replace(' ', 'T');
    }
    dateStr = `${dateStr}Z`;
  }

  return new Date(dateStr);
};

/**
 * Formats a date string as a short date.
 * Example: "2026-07-06" -> "06 Jul 2026"
 */
export const formatDate = (date: string): string =>
  parseUTCDate(date).toLocaleDateString('en-US', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

/**
 * Formats a date string as a short date with time.
 * Example: "2026-07-06T10:30:00" -> "06 Jul 2026, 10:30 AM"
 */
export const formatDateTime = (date: string): string =>
  parseUTCDate(date).toLocaleString('en-US', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

/**
 * Converts an enum-like value to a readable label.
 * Example: "IN_PROGRESS" -> "In Progress"
 */
export const formatLabel = (value: string): string =>
  value
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());
