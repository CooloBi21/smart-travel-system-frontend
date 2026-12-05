import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  CreditCard,
  MessageSquare,
  Receipt,
  RefreshCw,
  Star,
  Users,
  XCircle,
} from 'lucide-react';

import {
  cancelMyBookingApi,
  getMyBookingsApi,
} from '../../api/bookings.api';
import {
  createReviewApi,
  getMyReviewsApi,
} from '../../api/reviews.api';
import './customer-pages.css';

function formatPrice(value) {
  return `${new Intl.NumberFormat('vi-VN').format(
    Number(value || 0),
  )} ₫`;
}

function formatDate(value) {
  if (!value) {
    return 'Chưa xác định';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Ngày không hợp lệ';
  }

  return new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'medium',
    timeZone: 'Asia/Ho_Chi_Minh',
  }).format(date);
}

function formatDateTime(value) {
  if (!value) {
    return 'Chưa xác định';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Ngày không hợp lệ';
  }

  return new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Ho_Chi_Minh',
  }).format(date);
}

function getDeparturePaymentState(departureDate) {
  if (!departureDate) {
    return 'missing';
  }

  const departureTime = new Date(departureDate).getTime();

  if (Number.isNaN(departureTime)) {
    return 'invalid';
  }

  return departureTime > Date.now() ? 'future' : 'past';
}

const bookingTabs = [
  {
    id: 'upcoming',
    label: 'Sắp tới',
    statuses: ['PENDING', 'CONFIRMED'],
  },
  {
    id: 'completed',
    label: 'Hoàn thành',
    statuses: ['COMPLETED'],
  },
  {
    id: 'cancelled',
    label: 'Đã hủy',
    statuses: ['CANCELLED'],
  },
];

function getPaymentStatusLabel(status) {
  switch (status) {
    case 'PENDING':
      return 'Chờ thanh toán';
    case 'SUCCESS':
      return 'Đã thanh toán';
    case 'FAILED':
      return 'Thanh toán thất bại';
    case 'CANCELLED':
      return 'Đã hủy thanh toán';
    default:
      return status;
  }
}

function getPaymentMethodLabel(method) {
  return method === 'SIMULATED'
    ? 'Thanh toán mô phỏng (SIMULATED)'
    : method || 'Chưa có thanh toán';
}

function getStatusLabel(status) {
  switch (status) {
    case 'CONFIRMED':
      return 'Đã xác nhận';
    case 'PENDING':
      return 'Chờ thanh toán';
    case 'CANCELLED':
      return 'Đã hủy';
    case 'COMPLETED':
      return 'Đã hoàn thành';
    default:
      return status || 'Không xác định';
  }
}

function getStatusClass(status) {
  switch (status) {
    case 'CONFIRMED':
      return 'status-confirmed';
    case 'PENDING':
      return 'status-pending';
    case 'CANCELLED':
      return 'status-cancelled';
    case 'COMPLETED':
      return 'status-completed';
    default:
      return 'status-default';
  }
}

export default function BookingHistoryPage() {
  const [bookings, setBookings] = useState([]);
  const [activeTab, setActiveTab] = useState('upcoming');
  const [reviewedBookingIds, setReviewedBookingIds] =
    useState(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reviewBookingId, setReviewBookingId] =
    useState(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [reviewSuccess, setReviewSuccess] = useState('');
  const [reviewLookupAvailable, setReviewLookupAvailable] =
    useState(true);
  const [cancellingBookingId, setCancellingBookingId] =
    useState(null);
  const [cancellationError, setCancellationError] =
    useState('');
  const [cancellationSuccess, setCancellationSuccess] =
    useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const activeBookingTab = bookingTabs.find(
    (tab) => tab.id === activeTab,
  );
  const filteredBookings = bookings.filter((booking) =>
    activeBookingTab.statuses.includes(booking.status),
  );

  useEffect(() => {
    let cancelled = false;

    const loadBookings = async () => {
      try {
        setLoading(true);
        setError('');

        const [bookingsResult, reviewsResult] =
          await Promise.allSettled([
            getMyBookingsApi(),
            getMyReviewsApi(),
          ]);

        if (bookingsResult.status === 'rejected') {
          throw bookingsResult.reason;
        }

        const response = bookingsResult.value;
        const reviewsResponse =
          reviewsResult.status === 'fulfilled'
            ? reviewsResult.value
            : [];

        if (cancelled) {
          return;
        }

        const data =
          response?.bookings ||
          response?.data ||
          response ||
          [];

        setBookings(
          Array.isArray(data) ? data : [],
        );

        const reviewsData = Array.isArray(reviewsResponse)
          ? reviewsResponse
          : [];

        const reviewedIds = new Set(
          reviewsData.map((review) =>
            Number(review.bookingId),
          ),
        );

        setReviewedBookingIds(reviewedIds);
        setReviewLookupAvailable(
          reviewsResult.status === 'fulfilled',
        );
      } catch (requestError) {
        if (cancelled) {
          return;
        }

        setError(
          requestError.response?.data?.message ||
            'Không thể tải lịch sử đặt tour.',
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadBookings();

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const handleSubmitReview = async (bookingId) => {
    try {
      setReviewLoading(true);
      setReviewError('');
      setReviewSuccess('');

      const normalizedRating = Number(reviewRating);
      const normalizedComment = reviewComment.trim();

      if (
        !Number.isInteger(normalizedRating) ||
        normalizedRating < 1 ||
        normalizedRating > 5
      ) {
        setReviewError('Đánh giá phải từ 1 đến 5 sao.');
        return;
      }

      if (!normalizedComment) {
        setReviewError('Vui lòng nhập nội dung đánh giá.');
        return;
      }

      await createReviewApi({
        bookingId: Number(bookingId),
        rating: normalizedRating,
        comment: normalizedComment,
      });

      setReviewedBookingIds((previousIds) =>
        new Set(previousIds).add(Number(bookingId)),
      );
      setReviewSuccess(
        'Đánh giá đã được gửi thành công.',
      );
      setReviewComment('');
      setReviewRating(5);
      setReviewBookingId(null);
    } catch (requestError) {
      setReviewError(
        requestError.response?.data?.message ||
          'Không thể gửi đánh giá.',
      );
    } finally {
      setReviewLoading(false);
    }
  };

  const handleCancelBooking = async (bookingId) => {
    const confirmed = window.confirm(
      'Bạn có chắc muốn hủy booking đang chờ thanh toán này?',
    );

    if (!confirmed) {
      return;
    }

    try {
      setCancellingBookingId(bookingId);
      setCancellationError('');
      setCancellationSuccess('');

      const cancelledBooking =
        await cancelMyBookingApi(bookingId);

      setBookings((currentBookings) =>
        currentBookings.map((booking) =>
          Number(booking.id) === Number(bookingId)
            ? { ...booking, ...cancelledBooking }
            : booking,
        ),
      );
      setCancellationSuccess(
        `Booking #${bookingId} đã được hủy.`,
      );
    } catch (requestError) {
      const status = requestError.response?.status;
      const fallbackMessage =
        status === 404
          ? 'Không tìm thấy booking hoặc bạn không có quyền truy cập.'
          : status === 409
            ? 'Booking không còn đủ điều kiện để hủy.'
            : 'Không thể hủy booking. Vui lòng thử lại.';

      setCancellationError(
        requestError.response?.data?.message || fallbackMessage,
      );
    } finally {
      setCancellingBookingId(null);
    }
  };

  return (
    <main className="page-container booking-history-page">
      <div className="page-header">
        <div>
          <span className="section-eyebrow">
            MY BOOKINGS
          </span>

          <h1>Lịch sử đặt tour</h1>

          <p>
            Theo dõi các booking của bạn trên Smart Travel
            System.
          </p>
        </div>

        <Link
          to="/my-reviews"
          className="secondary-button"
        >
          <MessageSquare size={16} />
          Đánh giá của tôi
        </Link>
      </div>

      {loading && (
        <div className="booking-history-skeleton" aria-label="Đang tải lịch sử đặt tour">
          <span /><span /><span />
        </div>
      )}

      {!loading && error && (
        <div className="error-state">
          <h2>Không thể tải lịch sử đặt tour</h2>
          <p>{error}</p>
          <button
            type="button"
            className="secondary-button"
            onClick={() => setReloadKey((value) => value + 1)}
          >
            <RefreshCw size={16} />
            Thử lại
          </button>
        </div>
      )}

      {!loading && !error && (
        <>
          <section className="booking-history-overview" aria-label="Tổng quan booking">
            <article><Receipt size={20} /><span>Tổng booking<strong>{bookings.length}</strong></span></article>
            <article><Clock3 size={20} /><span>Đang theo dõi<strong>{bookings.filter((item) => ['PENDING', 'CONFIRMED'].includes(item.status)).length}</strong></span></article>
            <article><CheckCircle2 size={20} /><span>Hoàn thành<strong>{bookings.filter((item) => item.status === 'COMPLETED').length}</strong></span></article>
          </section>

          <div className="booking-tabs" role="tablist" aria-label="Lọc booking">
            {bookingTabs.map((tab) => {
              const count = bookings.filter((booking) =>
                tab.statuses.includes(booking.status),
              ).length;

              return (
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  className={`booking-tab ${
                    activeTab === tab.id ? 'active' : ''
                  }`}
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                >
                  {tab.label}
                  <span>{count}</span>
                </button>
              );
            })}
          </div>

          {reviewSuccess && (
            <p className="state-message">{reviewSuccess}</p>
          )}

          {cancellationSuccess && (
            <p className="state-message">
              {cancellationSuccess}
            </p>
          )}

          {cancellationError && (
            <p className="error-message">
              {cancellationError}
            </p>
          )}

          {!reviewLookupAvailable && (
            <p className="state-message">
              Chưa thể xác minh trạng thái đánh giá. Danh sách booking vẫn được hiển thị.
            </p>
          )}

          {bookings.length === 0 ? (
            <div className="empty-state">
              <Receipt size={42} />

              <h2>Chưa có booking</h2>

              <p>Bạn chưa thực hiện đặt tour nào.</p>

              <Link
                to="/explore"
                className="primary-button"
              >
                Khám phá tour
              </Link>
            </div>
          ) : filteredBookings.length === 0 ? (
            <div className="empty-state">
              <Receipt size={42} />
              <h2>Không có booking {activeBookingTab.label}</h2>
              <p>Booking thuộc trạng thái này sẽ hiển thị tại đây.</p>
            </div>
          ) : (
            <div className="booking-list">
            {filteredBookings.map((booking) => {
              const departurePaymentState =
                getDeparturePaymentState(booking.departureDate);
              const paymentStatus =
                booking.payment?.status || booking.paymentStatus || null;
              const pendingVnpay = booking.payment?.paymentMethod === 'VNPAY' && paymentStatus === 'PENDING';
              const canPay =
                booking.status === 'PENDING' &&
                paymentStatus !== 'SUCCESS' &&
                departurePaymentState === 'future';

              return (
                <article
                  className="booking-card"
                  key={booking.id}
                >
                <div className="booking-card-header">
                  <div>
                    <span className="booking-label">
                      Booking #{booking.id}
                    </span>

                    <h2>
                      {booking.tourTitle ||
                        'Tên tour chưa có trong dữ liệu booking'}
                    </h2>
                  </div>

                  <div className="booking-card-statuses">
                    <span className={`status-badge ${getStatusClass(booking.status)}`}>
                      {getStatusLabel(booking.status)}
                    </span>
                    {paymentStatus && (
                      <span className={`status-badge payment-${paymentStatus.toLowerCase()}`}>
                        {getPaymentStatusLabel(paymentStatus)}
                      </span>
                    )}
                  </div>
                </div>

                {booking.historicalDataSource === 'LEGACY_LIVE' && (
                  <p className="historical-data-note">
                    Booking cũ: thông tin tour đang được tham chiếu từ dữ liệu hiện tại.
                  </p>
                )}

                <div className="booking-info-grid">
                  <div>
                    <CalendarDays size={18} />

                    <span>
                      Ngày khởi hành:{' '}
                      {booking.departureDate
                        ? formatDate(booking.departureDate)
                        : 'Chưa có trong dữ liệu booking'}
                    </span>
                  </div>

                  <div>
                    <Users size={18} />

                    <span>
                      {booking.guestCount} khách
                    </span>
                  </div>

                  <div>
                    <Receipt size={18} />
                    <span>
                      Công ty: {booking.companyName || 'Chưa xác định'}
                    </span>
                  </div>

                  <div>
                    <CreditCard size={18} />

                    <span>
                      Tổng tiền: {formatPrice(booking.totalAmount)}
                    </span>
                  </div>

                  {typeof paymentStatus === 'string' &&
                    paymentStatus && (
                      <div>
                        <CreditCard size={18} />
                        <span>
                          Thanh toán:{' '}
                          {getPaymentStatusLabel(paymentStatus)}
                        </span>
                      </div>
                    )}

                  {booking.payment && (
                    <div>
                      <CreditCard size={18} />
                      <span>
                        {getPaymentMethodLabel(
                          booking.payment.paymentMethod,
                        )}
                        {' · '}Payment #{booking.payment.id}
                        {' · '}{formatPrice(booking.payment.amount)}
                      </span>
                    </div>
                  )}

                  {booking.payment?.paidAt && (
                    <div>
                      <CalendarDays size={18} />
                      <span>
                        Thanh toán lúc:{' '}
                        {formatDateTime(booking.payment.paidAt)}
                      </span>
                    </div>
                  )}

                  <div>
                    <CalendarDays size={18} />
                    <span>
                      Đặt lúc: {formatDateTime(booking.createdAt)}
                    </span>
                  </div>
                </div>

                <div className="booking-card-footer">
                  <span>
                    Đơn giá:{' '}
                    <strong>
                      {formatPrice(
                        booking.unitPrice,
                      )}
                    </strong>
                  </span>

                  <div className="booking-actions">
                    {booking.status === 'PENDING' &&
                      paymentStatus !== 'SUCCESS' && !pendingVnpay && (
                      <button
                        type="button"
                        className="secondary-button"
                        disabled={
                          Number(cancellingBookingId) ===
                          Number(booking.id)
                        }
                        onClick={() =>
                          handleCancelBooking(booking.id)
                        }
                      >
                        <XCircle size={16} />
                        {Number(cancellingBookingId) ===
                        Number(booking.id)
                          ? 'Đang hủy...'
                          : 'Hủy đặt chỗ'}
                      </button>
                    )}

                    {booking.status === 'PENDING' && pendingVnpay && (
                      <span className="booking-action-reason">Thanh toán VNPay đang chờ xác minh; chưa thể hủy booking.</span>
                    )}

                    {booking.status === 'CONFIRMED' && (
                      <span className="booking-action-reason">
                        Chưa hỗ trợ hủy booking đã xác nhận vì chưa có quy trình hoàn tiền.
                      </span>
                    )}

                    {booking.status === 'COMPLETED' &&
                      reviewLookupAvailable &&
                      !reviewedBookingIds.has(
                        Number(booking.id),
                      ) && (
                      <button
                        type="button"
                        className="secondary-button"
                        onClick={() => {
                          setReviewBookingId(booking.id);
                          setReviewError('');
                          setReviewSuccess('');
                          setReviewRating(5);
                          setReviewComment('');
                        }}
                      >
                        <Star size={16} />
                        Đánh giá
                      </button>
                    )}

                    {canPay && (
                      <Link
                        to={`/payment/${booking.id}`}
                        className="primary-button"
                      >
                        Thanh toán
                        <ArrowRight size={16} />
                      </Link>
                    )}

                    {booking.status === 'PENDING' &&
                      paymentStatus !== 'SUCCESS' &&
                      departurePaymentState === 'past' && (
                        <span className="error-message">
                          Lịch khởi hành đã qua, không thể thanh toán.
                        </span>
                      )}

                    {booking.status === 'PENDING' &&
                      paymentStatus !== 'SUCCESS' &&
                      departurePaymentState === 'missing' && (
                        <span className="error-message">
                          Thiếu ngày khởi hành, không thể thanh toán.
                        </span>
                      )}

                    {booking.status === 'PENDING' &&
                      paymentStatus !== 'SUCCESS' &&
                      departurePaymentState === 'invalid' && (
                        <span className="error-message">
                          Ngày khởi hành không hợp lệ, không thể thanh toán.
                        </span>
                      )}

                    <Link
                      to={`/payment/${booking.id}`}
                      className="secondary-button"
                    >
                      Xem chi tiết
                    </Link>
                  </div>
                </div>

                {reviewBookingId === booking.id && (
                  <div className="review-form">
                    <h3>Đánh giá tour</h3>

                    <div className="review-rating">
                      <span className="review-field-label">Mức đánh giá <strong>{reviewRating}/5</strong></span>
                      <div className="review-star-picker" role="radiogroup" aria-label="Chọn mức đánh giá">
                        {[1, 2, 3, 4, 5].map((rating) => (
                          <button
                            type="button"
                            role="radio"
                            aria-checked={reviewRating === rating}
                            aria-label={`${rating} sao`}
                            key={rating}
                            disabled={reviewLoading}
                            onClick={() => setReviewRating(rating)}
                          >
                            <Star size={28} fill={rating <= reviewRating ? 'currentColor' : 'none'} />
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="review-comment">
                      <label htmlFor={`comment-${booking.id}`}>
                        Nội dung đánh giá
                      </label>

                      <textarea
                        id={`comment-${booking.id}`}
                        value={reviewComment}
                        onChange={(event) =>
                          setReviewComment(event.target.value)
                        }
                        placeholder="Chia sẻ trải nghiệm của bạn..."
                        maxLength={5000}
                        rows={4}
                        disabled={reviewLoading}
                        required
                      />
                      <small>{reviewComment.length}/5000 ký tự</small>
                    </div>

                    {reviewError && (
                      <p className="error-state">
                        {reviewError}
                      </p>
                    )}

                    <div className="booking-actions">
                      <button
                        type="button"
                        className="primary-button"
                        onClick={() =>
                          handleSubmitReview(booking.id)
                        }
                        disabled={reviewLoading}
                      >
                        {reviewLoading
                          ? 'Đang gửi...'
                          : 'Gửi đánh giá'}
                      </button>

                      <button
                        type="button"
                        className="secondary-button"
                        onClick={() => {
                          setReviewBookingId(null);
                          setReviewError('');
                        }}
                        disabled={reviewLoading}
                      >
                        Hủy
                      </button>
                    </div>
                  </div>
                )}
                </article>
              );
            })}
            </div>
          )}
        </>
      )}
    </main>
  );
}
