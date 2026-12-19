import DemandForecastPanel from '../DemandForecastPanel';
import AnalyticsInsights from '../AnalyticsInsights';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock3,
  LoaderCircle,
  Map,
  Plus,
  RotateCw,
} from 'lucide-react';


import PageContainer from '../../components/layout/PageContainer';
import { getCompanyAnalyticsApi } from '../../api/analytics.api';
import { getMyCompanyApi } from '../../api/company.api';
import { getMyToursApi } from '../../api/tours.api';
import { getCompanyBookingsApi } from '../../api/bookings.api';
import { getCompanyReviewsApi } from '../../api/reviews.api';

import './company-pages.css';

function formatCurrency(value) {
  if (value === null || value === undefined || value === '' || !Number.isFinite(Number(value))) return '—';
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(Number(value));
}

function normalizeList(response) {
  if (Array.isArray(response)) {
    return response;
  }

  if (Array.isArray(response?.data)) {
    return response.data;
  }

  if (Array.isArray(response?.tours)) {
    return response.tours;
  }

  if (Array.isArray(response?.bookings)) {
    return response.bookings;
  }

  return [];
}

export default function DashboardPage() {
  const [company, setCompany] = useState(null);
  const [tours, setTours] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [reviewSummary, setReviewSummary] = useState({
    totalReviews: 0,
    averageRating: 0,
    ratingDistribution: {
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0,
    },
  });
  const [analytics, setAnalytics] = useState({
    overview: {},
    bookingStatuses: [],
    monthlyBookings: [],
    insights: null,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [analyticsError, setAnalyticsError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const loadDashboard = async () => {
      try {
        setLoading(true);
        setError('');
        setAnalyticsError('');

        const [
          companyResponse,
          toursResponse,
          bookingsResponse,
          reviewsResponse,
        ] = await Promise.all([
          getMyCompanyApi(),
          getMyToursApi(),
          getCompanyBookingsApi(),
          getCompanyReviewsApi(),
        ]);

        if (cancelled) {
          return;
        }

        setCompany(companyResponse);
        setTours(normalizeList(toursResponse));
        setBookings(normalizeList(bookingsResponse));

        const reviewData = reviewsResponse?.summary ?? reviewsResponse;

        setReviewSummary({
          totalReviews: Number(reviewData?.totalReviews ?? 0),
          averageRating: Number(reviewData?.averageRating ?? 0),
          ratingDistribution: {
            1: Number(reviewData?.ratingDistribution?.[1] ?? 0),
            2: Number(reviewData?.ratingDistribution?.[2] ?? 0),
            3: Number(reviewData?.ratingDistribution?.[3] ?? 0),
            4: Number(reviewData?.ratingDistribution?.[4] ?? 0),
            5: Number(reviewData?.ratingDistribution?.[5] ?? 0),
          },
        });
        setError('');

        try {
          const analyticsResponse = await getCompanyAnalyticsApi();

          if (cancelled) {
            return;
          }

          setAnalytics({
            overview: analyticsResponse?.overview ?? {},
            bookingStatuses: Array.isArray(
              analyticsResponse?.bookingStatuses,
            )
              ? analyticsResponse.bookingStatuses
              : [],
            monthlyBookings: Array.isArray(
              analyticsResponse?.monthlyBookings,
            )
              ? analyticsResponse.monthlyBookings
              : [],
            insights: analyticsResponse?.insights ?? null,
          });
          setAnalyticsError('');
        } catch (requestError) {
          if (cancelled) {
            return;
          }

          setAnalytics({
            overview: {},
            bookingStatuses: [],
            monthlyBookings: [],
            insights: null,
          });
          setAnalyticsError(
            requestError?.response?.data?.message ||
              'Không thể tải dữ liệu phân tích.',
          );
        }
      } catch (requestError) {
        if (cancelled) {
          return;
        }

        setError(
          requestError?.response?.data?.message ||
            'Không thể tải dữ liệu dashboard công ty.',
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadDashboard();

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const statistics = useMemo(() => {
    const overview = analytics.overview;

    const countBookings = (status) => {
      const item = analytics.bookingStatuses.find(
        (booking) => booking.status === status,
      );

      return item
        ? Number(item.count ?? 0)
        : bookings.filter((booking) => booking.status === status).length;
    };

    return {
      totalTours: Number(overview.totalTours ?? tours.length),
      publishedTours: Number(
        overview.publishedTours ??
          tours.filter((tour) => tour.status === 'PUBLISHED').length,
      ),
      draftTours: tours.filter((tour) => tour.status === 'DRAFT').length,
      pausedTours: tours.filter((tour) => tour.status === 'PAUSED').length,
      archivedTours: tours.filter((tour) => tour.status === 'ARCHIVED').length,

      totalBookings: Number(overview.totalBookings ?? bookings.length),
      pendingBookings: countBookings('PENDING'),
      confirmedBookings: Number(
        overview.confirmedBookings ?? countBookings('CONFIRMED'),
      ),
      completedBookings: Number(
        overview.completedBookings ?? countBookings('COMPLETED'),
      ),
      cancelledBookings: Number(
        overview.cancelledBookings ?? countBookings('CANCELLED'),
      ),
      totalRevenue:
        overview.totalSuccessfulPaymentValue == null
          ? null
          : Number(overview.totalSuccessfulPaymentValue),
      simulatedPaymentValue: overview.simulatedPaymentValue == null ? null : Number(overview.simulatedPaymentValue),
      totalBookingValue:
        overview.totalBookingValue == null
          ? null
          : Number(overview.totalBookingValue),
      successfulPaymentCount:
        overview.successfulPaymentCount == null
          ? null
          : Number(overview.successfulPaymentCount),
      pendingUnpaidBookings:
        overview.pendingUnpaidBookings == null
          ? null
          : Number(overview.pendingUnpaidBookings),
    };
  }, [analytics, tours, bookings]);

  const monthlyBookingPeak = Math.max(
    1,
    ...analytics.monthlyBookings.map((item) => Number(item.bookingCount) || 0),
  );

  if (loading) {
    return (
      <PageContainer>
        <div className="company-dashboard-skeleton" role="status" aria-label="Đang tải dashboard">
          <div className="company-dashboard-skeleton-heading" />
          <div className="company-dashboard-skeleton-grid">
            {[1, 2, 3, 4].map((item) => (
              <div key={item} />
            ))}
          </div>
          <LoaderCircle size={20} className="company-dashboard-spinner" />
          <span>Đang tải dữ liệu doanh nghiệp...</span>
        </div>
      </PageContainer>
    );
  }

  if (error) {
    return (
      <PageContainer>
        <div className="company-page-state error" role="alert">
          <div>
            <h1>Không thể tải dashboard</h1>
            <p>{error}</p>
            <button
              type="button"
              className="company-dashboard-retry"
              onClick={() => setReloadKey((key) => key + 1)}
            >
              <RotateCw size={16} />
              Thử lại
            </button>
          </div>
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <div className="company-page company-dashboard-page">
        <div className="company-page-header">
          <div>
            <p className="company-dashboard-eyebrow">
              TỔNG QUAN DOANH NGHIỆP
            </p>

            <h1>
              {company?.name || 'Company Dashboard'}
            </h1>

            <p>
              Tổng quan hoạt động của doanh nghiệp trên
              Smart Travel System.
            </p>
          </div>

          <div className="company-dashboard-header-actions">
            <Link to="/company/tours" className="company-secondary-button">
              Quản lý tour <ArrowRight size={16} />
            </Link>
            <Link to="/company/tours/new" className="company-primary-button">
              <Plus size={16} /> Tạo tour
            </Link>
          </div>
        </div>

        {(statistics.draftTours > 0 ||
          statistics.pendingBookings > 0 ||
          statistics.pendingUnpaidBookings > 0) && (
          <section className="company-dashboard-attention" aria-labelledby="company-attention-title">
            <div>
              <span className="company-dashboard-attention-icon">
                <Clock3 size={19} />
              </span>
              <div>
                <h2 id="company-attention-title">Cần chú ý</h2>
                <p>
                  {statistics.draftTours > 0 && `${statistics.draftTours} tour nháp`}
                  {statistics.draftTours > 0 && statistics.pendingBookings > 0 ? ' · ' : ''}
                  {statistics.pendingBookings > 0 && `${statistics.pendingBookings} booking đang chờ`}
                  {(statistics.draftTours > 0 || statistics.pendingBookings > 0) &&
                  statistics.pendingUnpaidBookings > 0 ? ' · ' : ''}
                  {statistics.pendingUnpaidBookings > 0 &&
                    `${statistics.pendingUnpaidBookings} booking chưa thanh toán`}
                </p>
              </div>
            </div>
            <Link to="/company/bookings">
              Xem booking <ArrowRight size={15} />
            </Link>
          </section>
        )}

        <section className="company-stats-grid">
          <article className="company-stat-card company-stat-card--primary">
            <span className="company-stat-icon"><Map size={20} /></span>
            <div className="company-stat-content">
              <span>Tổng số tour</span>
              <strong>{statistics.totalTours}</strong>
              <small>{statistics.publishedTours} xuất bản · {statistics.draftTours} nháp · {statistics.pausedTours} tạm dừng</small>
            </div>
          </article>

          <article className="company-stat-card company-stat-card--primary">
            <span className="company-stat-icon success"><CheckCircle2 size={20} /></span>
            <div className="company-stat-content">
              <span>Tổng đơn đặt tour</span>
              <strong>{statistics.totalBookings}</strong>
              <small>{statistics.pendingBookings} chờ · {statistics.confirmedBookings} xác nhận · {statistics.completedBookings} hoàn tất · {statistics.cancelledBookings} đã hủy</small>
            </div>
          </article>

          <article className="company-stat-card company-stat-card--primary">
            <span className="company-stat-icon success"><CheckCircle2 size={20} /></span>
            <div className="company-stat-content">
              <span>Giá trị thanh toán thành công</span>
              <strong>{statistics.totalRevenue === null ? 'Chưa có dữ liệu' : formatCurrency(statistics.totalRevenue)}</strong>
              <small><span className="company-dashboard-test-label">Thanh toán thử nghiệm</span> · {statistics.successfulPaymentCount ?? '—'} giao dịch</small>
            </div>
          </article>

          <article className="company-stat-card company-stat-card--primary">
            <span className="company-stat-icon"><CheckCircle2 size={20} /></span>
            <div className="company-stat-content">
              <span>Tổng giá trị booking</span>
              <strong>{statistics.totalBookingValue === null ? 'Chưa có dữ liệu' : formatCurrency(statistics.totalBookingValue)}</strong>
              <small>Giá trị booking không đồng nghĩa tiền đã thanh toán</small>
            </div>
          </article>
        </section>

        {reviewSummary.totalReviews > 0 && <p className="company-dashboard-review-summary">
          {reviewSummary.totalReviews} đánh giá <span aria-hidden="true">·</span> Trung bình {Number(reviewSummary.averageRating).toFixed(1)}/5 sao
        </p>}
        {analyticsError && <p className="company-dashboard-empty" role="status">{analyticsError}</p>}

        <section className="company-dashboard-grid">
          <div className="company-dashboard-card">
            <div className="company-dashboard-card-header">
              <div>
                <h2>Tình trạng booking</h2>
                <p>
                  Phân bố booking hiện tại của doanh nghiệp.
                </p>
              </div>
            </div>

            <div className="company-dashboard-list">
              <div>
                <span>Chờ xử lý</span>
                <strong>
                  {statistics.pendingBookings}
                </strong>
              </div>

              <div>
                <span>Đã xác nhận</span>
                <strong>
                  {statistics.confirmedBookings}
                </strong>
              </div>

              <div>
                <span>Đã hoàn tất</span>
                <strong>
                  {statistics.completedBookings}
                </strong>
              </div>

              <div>
                <span>Đã hủy</span>
                <strong>{statistics.cancelledBookings}</strong>
              </div>
            </div>
            {statistics.totalBookings === 0 && (
              <p className="company-dashboard-empty">
                Chưa có booking để thống kê.
              </p>
            )}
          </div>

          <div className="company-dashboard-card">
            <div className="company-dashboard-card-header">
              <div>
                <h2>Tour của doanh nghiệp</h2>
                <p>
                  Tổng quan trạng thái các tour đang quản lý.
                </p>
              </div>
            </div>

            <div className="company-dashboard-list">
              <div>
                <span>Đã xuất bản</span>
                <strong>
                  {statistics.publishedTours}
                </strong>
              </div>

              <div>
                <span>Bản nháp</span>
                <strong>
                  {statistics.draftTours}
                </strong>
              </div>

              <div>
                <span>Tạm dừng</span>
                <strong>
                  {statistics.pausedTours}
                </strong>
              </div>

              <div>
                <span>Đã lưu trữ</span>
                <strong>{statistics.archivedTours}</strong>
              </div>
            </div>
            {tours.length === 0 && (
              <p className="company-dashboard-empty">
                Chưa có tour để thống kê.
              </p>
            )}
          </div>
        </section>

        <section className="company-dashboard-card">
          <div className="company-dashboard-card-header">
            <div>
              <h2>Đánh giá khách hàng</h2>
              <p>Phân bố số sao từ các đánh giá của khách hàng.</p>
            </div>
          </div>

          {reviewSummary.totalReviews > 0 ? (
            <div className="company-dashboard-list company-rating-list">
              {[5, 4, 3, 2, 1].map((rating) => {
                const count = reviewSummary.ratingDistribution?.[rating] ?? 0;
                const percentage = (count / reviewSummary.totalReviews) * 100;

                return (
                  <div key={rating}>
                    <span>{rating} sao</span>
                    <span className="company-rating-track" aria-hidden="true">
                      <span style={{ width: `${percentage}%` }} />
                    </span>
                    <strong>{count}</strong>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="company-dashboard-empty">
              Chưa có đánh giá để thống kê.
            </p>
          )}
        </section>

        <DemandForecastPanel scope="COMPANY" className="company-dashboard-card" />

        {!analyticsError && (
          <section className="company-dashboard-analytics" aria-labelledby="company-analytics-title">
            <div className="company-dashboard-analytics-heading">
              <span className="company-dashboard-analytics-icon" aria-hidden="true"><BarChart3 size={22} /></span>
              <div>
                <h2 id="company-analytics-title">Phân tích hoạt động</h2>
                <p>Thống kê tương tác và phản hồi khách hàng.</p>
              </div>
            </div>
            <div className="company-dashboard-insights">
              <AnalyticsInsights
                insights={analytics.insights}
                className="company-dashboard-card"
                includeTrend={false}
                behaviorTitle="Hành vi khách hàng"
              />
            </div>
          </section>
        )}

        <section className="company-dashboard-card">
          <div className="company-dashboard-card-header">
            <div>
              <h2>Xu hướng booking theo tháng</h2>
              <p>
                Thanh biểu thị số đơn đặt tour được tạo; giá trị thanh toán theo tháng ghi nhận, gồm cả giao dịch thử nghiệm.
                Múi giờ Việt Nam.
              </p>
            </div>
          </div>

          {analyticsError ? (
            <p className="company-dashboard-empty" role="status">
              {analyticsError}
            </p>
          ) : analytics.monthlyBookings.length > 0 ? (
            <div className="company-monthly-chart" role="list" aria-label="Booking và giá trị thanh toán theo tháng">
              {analytics.monthlyBookings.map((item) => {
                const bookingCount = Number(item.bookingCount) || 0;
                return (
                  <div className="company-monthly-chart-row" role="listitem" key={item.month}>
                    <span className="company-monthly-chart-month">{item.month}</span>
                    <div className="company-monthly-chart-track" aria-hidden="true">
                      <span style={{ width: `${(bookingCount / monthlyBookingPeak) * 100}%` }} />
                    </div>
                    <strong>{bookingCount} booking</strong>
                    <span className="company-monthly-chart-value">{formatCurrency(item.revenue)}</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="company-dashboard-empty">
              Chưa có dữ liệu booking theo tháng.
            </p>
          )}
        </section>
      </div>
    </PageContainer>
  );
}
