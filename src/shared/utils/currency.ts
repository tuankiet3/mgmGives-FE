export const formatCurrency = (amount: number): string => {
  return `${new Intl.NumberFormat('vi-VN').format(amount)} VND`;
};

export const formatVND = (value: number): string =>
  `${new Intl.NumberFormat('vi-VN').format(value)} VND`;

/**
 * Formats a raw number into a compact format using K, M, B, T suffixes.
 * - Under 1000: returns the number as a string (e.g. 950 -> "950")
 * - 1,250 -> "1.3K" (1 decimal max for K/M)
 * - 2,450,000,000 -> "2.45B" (2 decimals max for B/T)
 * - Removes unnecessary trailing zeroes.
 */
export const formatCompactNumber = (value: number): string => {
  const absValue = Math.abs(value);
  if (absValue < 1000) return value.toString();

  const thresholds = [
    { suffix: 'T', divisor: 1e12, maxDecimals: 2 },
    { suffix: 'B', divisor: 1e9, maxDecimals: 2 },
    { suffix: 'M', divisor: 1e6, maxDecimals: 1 },
    { suffix: 'K', divisor: 1e3, maxDecimals: 1 },
  ];

  for (const { suffix, divisor, maxDecimals } of thresholds) {
    if (absValue >= divisor) {
      const val = value / divisor;
      const formattedVal = val.toFixed(maxDecimals);
      return parseFloat(formattedVal) + suffix;
    }
  }

  return value.toString();
};

/**
 * Formats a raw number with commas as thousands separators (English style) and adds currency code.
 * Example: 9200000 -> "9,200,000 VND"
 */
export const formatFullCurrency = (value: number, currency = 'VND'): string => {
  const formatted = new Intl.NumberFormat('en-US').format(value);
  return `${formatted} ${currency}`;
};

/**
 * Formats a currency amount specifically for progress displays.
 * Uses VND as currency code instead of ₫/đ symbol.
 * Converts amounts >= 1,000,000,000 (1 billion) to 'B VND' suffix (e.g. 3,000,000,000 -> '3B VND').
 */
export const formatProgressCurrency = (amount: number): string => {
  const absAmount = Math.abs(amount);
  if (absAmount >= 1e9) {
    const val = amount / 1e9;
    const formattedVal = parseFloat(val.toFixed(2));
    return `${formattedVal}B VND`;
  }
  if (absAmount >= 100_000_000) {
    const val = amount / 1e6;
    const formattedVal = parseFloat(val.toFixed(2));
    return `${formattedVal}M VND`;
  }
  return `${new Intl.NumberFormat('vi-VN').format(amount)} VND`;
};

export const formatProgressCurrencyParts = (amount: number): { number: string; unit: string } => {
  const formatted = formatProgressCurrency(amount);
  const index = formatted.lastIndexOf(' VND');
  if (index !== -1) {
    return {
      number: formatted.substring(0, index),
      unit: 'VND',
    };
  }
  return { number: formatted, unit: '' };
};
