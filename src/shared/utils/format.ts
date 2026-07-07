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
 * Formats a date string as a short date.
 * Example: "2026-07-06" -> "06 Jul 2026"
 */
export const formatDate = (date: string): string =>
  new Date(date).toLocaleDateString('en-US', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

/**
 * Formats a date string as a short date with time.
 * Example: "2026-07-06T10:30:00" -> "06 Jul 2026, 10:30 AM"
 */
export const formatDateTime = (date: string): string =>
  new Date(date).toLocaleString('en-US', {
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
