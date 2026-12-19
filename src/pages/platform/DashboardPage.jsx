import {
  useCallback,
  useEffect,
  useState,
} from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CalendarCheck2,
  Clock3,
  Compass,
  RefreshCw,
  Users,
} from 'lucide-react';


import { getCompaniesApi } from '../../api/company.api';
import { getAdminCategoriesApi } from '../../api/reference-data.api';
import { getPlatformAnalyticsApi } from '../../api/analytics.api';

import './platform-pages.css';

function formatCount(value) {
  if (value === null || value === undefined || value === '') {
    return '—';
  }

  const count = Number(value);

  return Number.isFinite(count)
    ? new Intl.NumberFormat('vi-VN').format(count)
    : '—';
}

function formatCurrency(value) {
  if (value === null || value === undefined || value === '') {
    return '—';
  }

  const amount = Number(value);

  return Number.isFinite(amount)
    ? new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND',
        maximumFractionDigits: 0,
      }).format(amount)
    : '—';
}

function formatBookingStatus(status) {
  const labels = {
    PENDING: 'Chờ xử lý',
    CONFIRMED: 'Đã xác nhận',
    COMPLETED: 'Đã hoàn thành',
    CANCELLED: 'Đã hủy',
  };

  return labels[status] || status || 'Không xác định';
}

export default function DashboardPage() {
  const [companies, setCompanies] = useState([]);
  const [categories, setCategories] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const [companyData, categoryData, analyticsData] =
        await Promise.all([
          getCompaniesApi(),
          getAdminCategoriesApi(),
          getPlatformAnalyticsApi(),
        ]);

      setCompanies(
        Array.isArray(companyData)
          ? companyData
          : [],
      );

      setCategories(
        Array.isArray(categoryData)
          ? categoryData
          : [],
      );

      setAnalytics(analyticsData);
    } catch (err) {
      console.error(err);

      setError(
        err?.response?.data?.message ||
          'Không thể tải dữ liệu dashboard.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadDashboard();
  }, [loadDashboard]);

  const totalCompanies = companies.length;

  const pendingCompanies = companies.filter(
    (company) => company.status === 'PENDING',
  ).length;

  const activeCompanies = companies.filter(
    (company) => company.status === 'ACTIVE',
  ).length;

  const totalCategories = categories.length;

  const activeCategories = categories.filter(
    (category) => category.isActive,
  ).length;
  const inactiveCategories = totalCategories - activeCategories;

  const overview = analytics?.overview;
  const pendingBookings = analytics?.bookingStatuses?.find(
    (item) => item.status === 'PENDING',
  )?.count;
  const dashboardIsEmpty =
    !loading &&
    !error &&
    companies.length === 0 &&
    categories.length === 0 &&
    [
      overview?.totalCompanies,
      overview?.totalTours,
      overview?.totalCustomers,
      overview?.totalBookings,
      overview?.totalSuccessfulPaymentValue,
    ].every((value) => value === 0);

  const metrics = [
    { label: 'Doanh nghiệp', value: totalCompanies, detailLabel: 'Đang hoạt động', detailValue: activeCompanies, icon: Building2, group: 'company' },
    { label: 'Tour', value: overview?.totalTours, detailLabel: 'Đã xuất bản', detailValue: overview?.publishedTours, icon: Compass, group: 'analytics' },
    { label: 'Booking', value: overview?.totalBookings, detailLabel: 'Chờ xử lý', detailValue: pendingBookings, icon: CalendarCheck2, group: 'analytics' },
    { label: 'Khách hàng', value: overview?.totalCustomers, icon: Users, group: 'analytics' },
  ];

  return (
    <div className="platform-dashboard-page">
      <section className="platform-page-header">
        <div>
          <span className="platform-page-eyebrow">
            PLATFORM OVERVIEW
          </span>

          <h1>Dashboard</h1>

          <p>
            Tổng quan quản trị nền tảng Smart Travel.
          </p>
        </div>

        <div className="platform-dashboard-header-actions">
          <Link to="/platform/companies" className="platform-secondary-button">
            Quản lý công ty <ArrowRight size={16} />
          </Link>
          <button
            type="button"
            className="platform-refresh-button"
            onClick={loadDashboard}
            disabled={loading}
          >
            <RefreshCw
              size={16}
              className={loading ? 'platform-spin' : ''}
            />
            {loading ? 'Đang tải' : 'Làm mới'}
          </button>
        </div>
      </section>

      {error && (
        <div className="platform-error platform-dashboard-feedback" role="alert">
          <span>{error}</span>
          <button
            type="button"
            className="platform-refresh-button"
            onClick={loadDashboard}
            disabled={loading}
          >
            <RefreshCw size={15} />
            Thử tải lại
          </button>
        </div>
      )}

      {loading && (
        <div className="platform-dashboard-skeleton" role="status" aria-label="Đang tải số liệu nền tảng">
          {[1, 2, 3, 4].map((item) => <span key={item} />)}
        </div>
      )}

      {dashboardIsEmpty && (
        <div className="platform-dashboard-empty" role="status">
          Nền tảng chưa có dữ liệu tổng quan.
        </div>
      )}

      {!loading && !error && pendingCompanies > 0 && (
        <section className="platform-dashboard-attention" aria-labelledby="platform-attention-title">
          <span className="platform-dashboard-attention-icon">
            <Clock3 size={19} />
          </span>
          <div>
            <h2 id="platform-attention-title">Có doanh nghiệp chờ xử lý</h2>
            <p>{formatCount(pendingCompanies)} doanh nghiệp đang chờ Platform Admin xem xét.</p>
          </div>
          <Link to="/platform/companies">
            Xem danh sách <ArrowRight size={15} />
          </Link>
        </section>
      )}

      <section className={`platform-dashboard-grid platform-dashboard-primary${loading ? ' is-loading' : ''}`}>
        {metrics.map(({ label, value, detailLabel, detailValue, icon: Icon, group }) => (
          <article
            className={`platform-stat-card ${group ? `platform-stat-${group}` : ''}`}
            key={label}
          >
            <span className="platform-stat-icon">
              <Icon size={20} />
            </span>
            <div className="platform-stat-content">
              <span>{label}</span>
              <strong>
                {loading || error ? '—' : formatCount(value)}
              </strong>
              {detailLabel && <small>{detailLabel}: {loading || error ? '—' : formatCount(detailValue)}</small>}
            </div>
          </article>
        ))}
      </section>

      {!loading && !error && <section className="platform-dashboard-breakdown">
        <article className="platform-section">
          <div className="platform-section-header"><div><h2>Trạng thái booking</h2><p>Số lượng booking toàn nền tảng theo trạng thái.</p></div></div>
          {analytics?.bookingStatuses?.length ? (
            <div className="platform-dashboard-status-list">
              {analytics.bookingStatuses.map((item) => <div key={item.status}><span>{formatBookingStatus(item.status)}</span><strong>{formatCount(item.count)}</strong></div>)}
            </div>
          ) : <div className="platform-empty-state">Chưa có dữ liệu trạng thái booking.</div>}
        </article>
      </section>}

      <section className="platform-section platform-dashboard-categories">
        <div className="platform-section-header">
          <div>
            <h2>Danh mục</h2>
            <p>Trạng thái hoạt động lấy từ dữ liệu danh mục hiện có.</p>
          </div>
        </div>

        {loading ? (
          <div className="platform-empty-state" role="status">
            Đang tải danh mục...
          </div>
        ) : error ? (
          <div className="platform-empty-state">
            Không thể hiển thị thống kê danh mục khi dữ liệu chưa tải thành công.
          </div>
        ) : totalCategories === 0 ? (
          <div className="platform-empty-state">
            Chưa có danh mục nào trên nền tảng.
          </div>
        ) : (
          <div className="platform-category-summary">
            <span>
              Đang hoạt động: {formatCount(activeCategories)}
            </span>

            <span>
              Ngừng hoạt động: {formatCount(inactiveCategories)}
            </span>
          </div>
        )}

      </section>

      {!loading && !error && <section className="platform-section platform-dashboard-monthly">
        <div className="platform-section-header"><div><h2>Booking theo tháng</h2><p>Số lượng và giá trị booking xác nhận/hoàn thành theo tháng tạo booking.</p></div></div>
        {analytics?.monthlyBookings?.length ? (
          <div className="platform-dashboard-month-list">
            {analytics.monthlyBookings.map((item) => <div key={item.month}><span>{item.month}</span><strong>{formatCount(item.bookingCount)} booking</strong><b>{formatCurrency(item.revenue)}</b></div>)}
          </div>
        ) : <div className="platform-empty-state">Chưa có dữ liệu booking theo tháng.</div>}
      </section>}

    </div>
  );
}
