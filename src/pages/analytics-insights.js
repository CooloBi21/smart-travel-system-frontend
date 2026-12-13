export const sentimentLabels = {
  POSITIVE: 'Tích cực',
  NEUTRAL: 'Trung lập',
  NEGATIVE: 'Tiêu cực',
  UNANALYZED: 'Chưa phân tích',
};

export function displayCount(value) {
  if (value === null || value === undefined || value === '') return '—';
  const number = Number(value);
  return Number.isSafeInteger(number) && number >= 0
    ? number.toLocaleString('vi-VN') : '—';
}

export function barWidth(count, maximum) {
  const amount = Number(count);
  const max = Number(maximum);
  return Number.isFinite(amount) && amount > 0 && Number.isFinite(max) && max > 0
    ? `${Math.min(100, amount * 100 / max)}%` : '0%';
}

export function validInsights(value) {
  return value && typeof value === 'object'
    && Array.isArray(value.bookingTrend)
    && Array.isArray(value.topTours)
    && Array.isArray(value.topDestinations)
    && Array.isArray(value.sentiment?.distribution)
    && value.sentiment.percentageBase === 'TOTAL_REVIEWS';
}
