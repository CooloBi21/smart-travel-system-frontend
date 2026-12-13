// Interpret the fixed DATA-04 historical replay contract; never turn missing data into zero.
const isCount = (n) => Number.isSafeInteger(n) && n >= 0;
const isExpected = (n) => typeof n === 'number' && Number.isFinite(n) && n >= 0;
const dateAt = (i) => new Date(Date.UTC(2026, 11, 7 + i)).toISOString().slice(0, 10);
const unavailable = (message) => ({ status: 'UNAVAILABLE', message });

export function forecastDisplay(data, scope) {
  if (!data || typeof data !== 'object') return unavailable('Dữ liệu dự báo không hợp lệ.');
  if (data.status === 'DISABLED') return { status: 'DISABLED', message: 'Dự báo mô phỏng chưa được bật trong môi trường này.' };
  if (data.status === 'UNAVAILABLE') return unavailable('Không thể sử dụng bộ dữ liệu dự báo thử nghiệm hiện tại.');
  if (data.scope !== scope || !['PLATFORM', 'COMPANY'].includes(scope) ||
      (scope === 'PLATFORM' ? data.companyId !== null : !Number.isSafeInteger(data.companyId) || data.companyId <= 0) ||
      data.source !== 'DATA04_SYNTHETIC_ONLY') return unavailable('Phạm vi hoặc nguồn dữ liệu dự báo không hợp lệ.');
  if (data.status === 'INSUFFICIENT_DATA') return { status: 'INSUFFICIENT_DATA', message: 'Chưa đủ dữ liệu lịch sử mô phỏng để dự báo. Không đồng nghĩa với nhu cầu bằng 0.' };
  const { history, forecast, coverage } = data;
  if (data.status !== 'READY' || data.model !== 'HISTORICAL_MEAN' || data.quality !== 'EXPERIMENTAL_LOW_RELIABILITY' ||
      data.timezone !== 'Asia/Ho_Chi_Minh' || data.asOf !== '2026-12-06' || data.horizonDays !== 7 ||
      coverage?.start !== '2026-07-01' || coverage?.end !== '2026-12-06' || coverage?.days !== 159 ||
      !isCount(history?.bookings) || history.bookings === 0 || !isCount(history.zeroDays) || history.zeroDays >= 159 ||
      forecast?.start !== dateAt(0) || forecast?.end !== dateAt(6) || !isExpected(forecast.expectedBookings) ||
      !Array.isArray(forecast.daily) || forecast.daily.length !== 7 ||
      !forecast.daily.every((row, i) => row?.date === dateAt(i) && isExpected(row.expectedBookings)) ||
      Math.abs(forecast.expectedBookings - history.bookings * 7 / 159) > 0.000001 ||
      !forecast.daily.every(row => Math.abs(row.expectedBookings - history.bookings / 159) <= 0.000001)) {
    return unavailable('Dữ liệu dự báo không hợp lệ.');
  }
  return { status: 'READY', history, forecast, coverage, companyId: data.companyId };
}

export const formatExpectedBookings = (n) => isExpected(n)
  ? new Intl.NumberFormat('vi-VN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)
  : '—';

export const formatForecastDate = (date) => typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)
  ? date.split('-').reverse().join('/') : '—';
