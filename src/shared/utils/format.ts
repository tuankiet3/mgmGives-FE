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
