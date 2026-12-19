import DemandForecastPanel from '../DemandForecastPanel';
import AnalyticsInsights from '../AnalyticsInsights';
import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  RefreshCw,
  WalletCards,
} from 'lucide-react';

import { getPlatformAnalyticsApi } from '../../api/analytics.api';

const STATUS_LABELS = {
  PENDING: 'Chờ xử lý',
  CONFIRMED: 'Đã xác nhận',
  COMPLETED: 'Hoàn thành',
  CANCELLED: 'Đã hủy',
};

function getValidNumber(value) {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  const number = Number(value);

  return Number.isFinite(number) && number >= 0
    ? number
    : null;
}

function formatNumber(value) {
  const number = getValidNumber(value);

  if (number === null) {
    return '—';
  }

  return new Intl.NumberFormat('vi-VN').format(number);
}

function formatCurrency(value) {
  const number = getValidNumber(value);

  if (number === null) {
    return '—';
  }

  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(number);
}

function formatMonth(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}$/.test(value)) {
    return '—';
  }

  const [year, month] = value.split('-').map(Number);

  if (month < 1 || month > 12) {
    return '—';
  }

  return `Tháng ${String(month).padStart(2, '0')}/${year}`;
}

function AnalyticsState({ children, isError = false }) {
  return (
    <div
      className={`platform-analytics-state${isError ? ' is-error' : ''}`}
      role={isError ? 'alert' : 'status'}
    >
      {children}
    </div>
  );
}

export default function AnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const result = await getPlatformAnalyticsApi();

      if (!result || typeof result !== 'object') {
        throw new Error('Dữ liệu phân tích trả về không hợp lệ.');
      }

      setData(result);
    } catch (err) {
      console.error('Không thể tải dữ liệu phân tích:', err);

      setData(null);

      setError(
        err?.response?.data?.message ||
          err?.message ||
          'Không thể tải dữ liệu phân tích.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadAnalytics();
  }, [loadAnalytics]);

  const overview = data?.overview;
  const bookingStatuses = data?.bookingStatuses;
  const monthlyBookings = data?.monthlyBookings;

  const hasOverview =
    overview !== null &&
    typeof overview === 'object' &&
    !Array.isArray(overview);

  const hasBookingStatuses = Array.isArray(bookingStatuses);
  const hasMonthlyBookings = Array.isArray(monthlyBookings);
  const successfulPaymentsByMethod =
    overview?.successfulPaymentsByMethod;
  const paymentMethods = [
    { key: 'SIMULATED', label: 'Mô phỏng', count: getValidNumber(successfulPaymentsByMethod?.SIMULATED?.count), amount: getValidNumber(successfulPaymentsByMethod?.SIMULATED?.amount) },
    { key: 'VNPAY', label: 'VNPay Sandbox', count: getValidNumber(successfulPaymentsByMethod?.VNPAY?.count), amount: getValidNumber(successfulPaymentsByMethod?.VNPAY?.amount) },
  ];
  const paymentBreakdownValid = paymentMethods.every((method) => method.count !== null && method.amount !== null);
  const paymentCountTotal = paymentBreakdownValid ? paymentMethods.reduce((sum, method) => sum + method.count, 0) : null;
  const paymentAmountTotal = paymentBreakdownValid ? paymentMethods.reduce((sum, method) => sum + method.amount, 0) : null;

  const stats = [
    {
      label: 'Tổng giá trị booking (mọi trạng thái)',
      value: overview?.totalBookingValue,
      icon: WalletCards,
      currency: true,
    },
    {
      label: 'Giá trị thanh toán thử nghiệm thành công',
      value: overview?.simulatedPaymentValue,
      icon: CheckCircle2,
      currency: true,
    },
    {
      label: 'Giao dịch thanh toán thành công',
      value: overview?.successfulPaymentCount,
      icon: CreditCard,
    },
  ];

  return (
    <div className="platform-page platform-analytics-page">
      <header className="platform-page-header">
        <div>
          <span className="platform-page-eyebrow">
            PLATFORM ADMIN
          </span>

          <h1>Phân tích hệ thống</h1>

          <p>
            Tổng quan hoạt động của nền tảng Smart Travel System.
          </p>
        </div>

        <button
          type="button"
          className="platform-refresh-button"
          onClick={loadAnalytics}
          disabled={loading}
        >
          <RefreshCw
            size={16}
            className={loading ? 'platform-spin' : ''}
            aria-hidden="true"
          />
          {loading ? 'Đang tải...' : 'Làm mới'}
        </button>
      </header>

      {error && (
        <div className="platform-analytics-feedback">
          <AnalyticsState isError>
            {error}
          </AnalyticsState>

          <button
            type="button"
            className="platform-refresh-button"
            onClick={loadAnalytics}
            disabled={loading}
          >
            <RefreshCw size={16} aria-hidden="true" />
            Thử lại
          </button>
        </div>
      )}

      {loading && !data ? (
        <div
          className="platform-analytics-skeleton"
          role="status"
          aria-label="Đang tải dữ liệu phân tích"
        >
          {Array.from({ length: 6 }, (_, index) => (
            <span key={index} />
          ))}
        </div>
      ) : !data ? (
        !error && (
          <AnalyticsState>
            Chưa có dữ liệu phân tích để hiển thị.
          </AnalyticsState>
        )
      ) : (
        <>
          <section
            className="platform-analytics-stats"
            aria-label="Thống kê tổng quan"
          >
            {stats.map((stat) => {
              const Icon = stat.icon;

              const value = stat.currency
                ? formatCurrency(stat.value)
                : formatNumber(stat.value);

              return (
                <article
                  className="platform-analytics-stat-card"
                  key={stat.label}
                >
                  <span className="platform-analytics-stat-icon">
                    <Icon size={21} aria-hidden="true" />
                  </span>

                  <div className="platform-analytics-stat-content">
                    <span>{stat.label}</span>
                    <strong>{loading ? '—' : value}</strong>
                  </div>
                </article>
              );
            })}
          </section>

          {!hasOverview && (
            <AnalyticsState isError>
              Dữ liệu thống kê tổng quan không hợp lệ hoặc chưa được cung cấp.
            </AnalyticsState>
          )}

          <div className="platform-analytics-grid">
            <section className="platform-section">
              <div className="platform-section-header">
                <div>
                  <h2>Trạng thái booking</h2>
                  <p>
                    Phân bố booking theo trạng thái hiện tại.
                  </p>
                </div>
              </div>

              {!hasBookingStatuses || bookingStatuses.length === 0 ? (
                <AnalyticsState>
                  Chưa có dữ liệu trạng thái booking.
                </AnalyticsState>
              ) : (
                <div className="platform-analytics-status-list">
                  {bookingStatuses.map((item, index) => (
                    <div
                      className="platform-analytics-status-row"
                      key={`${item.status ?? 'unknown'}-${index}`}
                    >
                      <span>
                        {STATUS_LABELS[item.status] ?? item.status ?? 'Không xác định'}
                      </span>

                      <strong>{formatNumber(item.count)}</strong>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="platform-section">
              <div className="platform-section-header">
                <div>
                  <h2>Hoạt động tour</h2>
                  <p>
                    Tình trạng tour trên nền tảng.
                  </p>
                </div>
              </div>

              {!hasOverview ? (
                <AnalyticsState>
                  Chưa có dữ liệu tổng quan tour.
                </AnalyticsState>
              ) : (
                <div className="platform-analytics-status-list">
                  <div className="platform-analytics-status-row">
                    <span>Tổng tour</span>
                    <strong>{formatNumber(overview.totalTours)}</strong>
                  </div>

                  <div className="platform-analytics-status-row">
                    <span>Đang xuất bản</span>
                    <strong>{formatNumber(overview.publishedTours)}</strong>
                  </div>
                </div>
              )}
            </section>

            <section className="platform-section platform-analytics-payments">
              <div className="platform-section-header">
                <div>
                  <h2>Thanh toán thử nghiệm theo phương thức</h2>
                  <p>Mỗi booking được tính tối đa một lần.</p>
                </div>
              </div>

              {!hasOverview || !paymentBreakdownValid ? (
                <AnalyticsState>
                  Chưa có dữ liệu phân loại phương thức thanh toán.
                </AnalyticsState>
              ) : (
                <div className="platform-payment-composition">
                  <section>
                    <div className="platform-payment-composition__heading"><strong>Theo số giao dịch</strong><span>{formatNumber(paymentCountTotal)} giao dịch</span></div>
                    <div className="platform-payment-bar" role="img" aria-label={`Phân bố ${formatNumber(paymentCountTotal)} giao dịch thanh toán thử nghiệm`}>
                      {paymentMethods.map((method, index) => <span key={method.key} className={`is-method-${index}`} style={{ width: paymentCountTotal > 0 ? `${method.count / paymentCountTotal * 100}%` : '0%' }} />)}
                    </div>
                    <div className="platform-payment-legend">
                      {paymentMethods.map((method, index) => <div key={method.key}><span className={`platform-payment-legend__dot is-method-${index}`} /><span>{method.label}</span><strong>{formatNumber(method.count)}</strong></div>)}
                    </div>
                  </section>
                  <section>
                    <div className="platform-payment-composition__heading"><strong>Theo giá trị thanh toán</strong><span>{formatCurrency(paymentAmountTotal)}</span></div>
                    <div className="platform-payment-bar" role="img" aria-label={`Phân bố giá trị thanh toán thử nghiệm ${formatCurrency(paymentAmountTotal)}`}>
                      {paymentMethods.map((method, index) => <span key={method.key} className={`is-method-${index}`} style={{ width: paymentAmountTotal > 0 ? `${method.amount / paymentAmountTotal * 100}%` : '0%' }} />)}
                    </div>
                    <div className="platform-payment-legend">
                      {paymentMethods.map((method, index) => <div key={method.key}><span className={`platform-payment-legend__dot is-method-${index}`} /><span>{method.label}</span><strong>{formatCurrency(method.amount)}</strong></div>)}
                    </div>
                  </section>
                </div>
              )}

              <p className="platform-analytics-note is-payment-note">Thanh toán thử nghiệm · không phải doanh thu thực nhận.</p>
            </section>
          </div>

          <DemandForecastPanel scope="PLATFORM" className="platform-section" />

          <AnalyticsInsights insights={data?.insights} className="platform-section" />

          <section className="platform-section platform-analytics-monthly">
            <div className="platform-section-header">
              <div>
                <h2>Booking theo tháng</h2>

                <p>Số lượng và giá trị booking xác nhận/hoàn thành theo tháng tạo booking.</p>
              </div>
            </div>

            {!hasMonthlyBookings || monthlyBookings.length === 0 ? (
              <AnalyticsState>
                Chưa có dữ liệu booking theo tháng.
              </AnalyticsState>
            ) : (
              <div className="platform-analytics-table-wrapper">
                <table className="platform-analytics-table">
                  <thead>
                    <tr>
                      <th scope="col">Tháng tạo booking</th>
                      <th scope="col">Số booking</th>
                      <th scope="col">Giá trị booking</th>
                    </tr>
                  </thead>

                  <tbody>
                    {monthlyBookings.map((item, index) => (
                      <tr
                        key={`${item.month ?? 'unknown'}-${index}`}
                      >
                        <td data-label="Tháng">{formatMonth(item.month)}</td>
                        <td data-label="Số booking">{formatNumber(item.bookingCount)}</td>
                        <td data-label="Giá trị booking">{formatCurrency(item.revenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <p className="platform-analytics-note">Giá trị booking không đồng nghĩa số tiền đã thu.</p>
          </section>
        </>
      )}
    </div>
  );
}
