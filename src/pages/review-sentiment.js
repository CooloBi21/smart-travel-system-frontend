// Sentiment metadata is independent of the customer's star rating.
export function getSentimentLabel(label) {
  switch (label) {
    case 'POSITIVE': return 'Tích cực';
    case 'NEUTRAL': return 'Trung lập';
    case 'NEGATIVE': return 'Tiêu cực';
    default: return 'Chưa phân tích';
  }
}

export function getCompanySentimentClass(label) {
  switch (label) {
    case 'POSITIVE': return 'sentiment-positive';
    case 'NEUTRAL': return 'sentiment-neutral';
    case 'NEGATIVE': return 'sentiment-negative';
    default: return 'sentiment-unknown';
  }
}

export function getSentimentModelName(version) {
  if (typeof version !== 'string' || !version.trim()) return 'Chưa xác định';
  if (version.startsWith('gemini:')) return 'Gemini (thử nghiệm)';
  if (version.startsWith('rule-based-')) return 'Rule-based (quy tắc)';
  return version;
}

export function formatConfidence(value, version) {
  if (value == null || (typeof value === 'string' && !value.trim())) {
    return 'Không cung cấp';
  }
  if (typeof value !== 'number' && typeof value !== 'string') return 'Không cung cấp';
  const score = Number(value);
  if (!Number.isFinite(score) || score < 0 || score > 1) return 'Không cung cấp';
  const percent = new Intl.NumberFormat('vi-VN', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(score * 100);
  const qualifier = typeof version === 'string' && version.startsWith('rule-based-')
    ? 'quy ước' : 'chưa hiệu chỉnh';
  return `${percent}% (${qualifier})`;
}
