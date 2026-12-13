const numberOrNull = (value) => {
  if (value === null || value === undefined || String(value).trim() === '') return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
};

// Compare saved preferences only. These labels never filter or re-rank API results.
export function getPreferenceDifferences(tour, preferences) {
  if (!preferences) return [];
  const differences = [];
  const destinationId = numberOrNull(tour?.destinationId);
  const preferredDestinationId = numberOrNull(preferences.preferredDestinationId);
  if (preferredDestinationId > 0) {
    if (!(destinationId > 0)) differences.push('Chưa có điểm đến để đối chiếu');
    else if (destinationId !== preferredDestinationId) differences.push('Khác điểm đến ưu tiên');
  }

  const min = numberOrNull(preferences.budgetMin);
  const max = numberOrNull(preferences.budgetMax);
  const price = numberOrNull(tour?.minPrice);
  if (min > 0 || max !== null) {
    if (price === null) differences.push('Chưa có giá để đối chiếu ngân sách');
    else if (max !== null && price > max) differences.push('Vượt ngân sách tối đa');
    else if (min !== null && price < min) differences.push('Dưới ngân sách tối thiểu');
  }

  const desiredDays = numberOrNull(preferences.preferredDurationDays);
  const days = numberOrNull(tour?.durationDays);
  if (desiredDays > 0) {
    if (!(days > 0)) differences.push('Chưa có thời lượng để đối chiếu');
    else if (days !== desiredDays) differences.push(`${days} ngày · mong muốn ${desiredDays} ngày`);
  }
  return differences;
}

export function formatCompatibilityScore(value) {
  const score = numberOrNull(value);
  return score !== null && score <= 1 ? `${Math.round(score * 100)}/100` : null;
}
