import { useEffect, useState } from 'react';
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom';
import {
  ArrowRight,
  CalendarDays,
  LoaderCircle,
  MapPin,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  getPublicDeparturesApi,
  getPublicTourApi,
} from '../../api/tours.api';
import { createBookingApi } from '../../api/bookings.api';
import { useAuth } from '../../context/useAuth';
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

  return new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'medium',
    timeZone: 'Asia/Ho_Chi_Minh',
  }).format(new Date(value));
}

function isBookableDeparture(departure) {
  if (!departure) {
    return false;
  }

  const departureTime = new Date(
    departure.departureDate,
  ).getTime();
  const availableSlots = departure.availableSlots;
  const hasCapacity = availableSlots !== null && availableSlots !== undefined &&
    Number.isFinite(Number(availableSlots)) && Number(availableSlots) > 0;

  return (
    departure.status === 'SCHEDULED' &&
    Number.isFinite(departureTime) &&
    departureTime > Date.now() &&
    hasCapacity
  );
}

export default function BookingPage() {
  const { companySlug, tourSlug } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const departureId = searchParams.get('departureId');

  const [tour, setTour] = useState(null);
  const [departure, setDeparture] = useState(null);

  const [guestCount, setGuestCount] = useState(1);
  const [contactName, setContactName] = useState(
    user?.fullName || '',
  );
  const [contactEmail, setContactEmail] = useState(
    user?.email || '',
  );
  const [contactPhone, setContactPhone] = useState('');
  const [specialRequest, setSpecialRequest] = useState('');

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    let cancelled = false;

    const loadBookingData = async () => {
      if (!departureId) {
        setError('Thiếu lịch khởi hành.');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError('');

        const [tourResponse, departuresResponse] = await Promise.all([
          getPublicTourApi(companySlug, tourSlug),
          getPublicDeparturesApi(companySlug, tourSlug),
        ]);

        if (cancelled) {
          return;
        }

        const tourData = tourResponse?.tour || tourResponse;
        const departureData =
          departuresResponse?.departures ||
          departuresResponse ||
          [];

        const selectedDeparture = departureData.find(
          (item) => String(item.id) === String(departureId),
        );

        setTour(tourData);

        if (!isBookableDeparture(selectedDeparture)) {
          setDeparture(null);
          setError(
            'Lịch khởi hành đã qua hoặc không còn cho phép đặt tour. Vui lòng chọn lịch khác.',
          );
          return;
        }

        setDeparture(selectedDeparture);
      } catch (requestError) {
        if (cancelled) {
          return;
        }

        setError(
          requestError.response?.data?.message ||
            'Không thể tải thông tin đặt tour.',
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadBookingData();

    return () => {
      cancelled = true;
    };
  }, [companySlug, tourSlug, departureId]);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (submitting) {
      return;
    }

    if (!isBookableDeparture(departure)) {
      setError(
        'Lịch khởi hành không còn hợp lệ. Vui lòng quay lại chọn lịch khác.',
      );
      return;
    }

    const normalizedGuestCount = Number(guestCount);
    const nextErrors = {};
    if (contactName.trim().length < 2) nextErrors.contactName = 'Vui lòng nhập họ tên hợp lệ.';
    if (!/^\S+@\S+\.\S+$/.test(contactEmail.trim())) nextErrors.contactEmail = 'Email chưa đúng định dạng.';
    if (!/^[0-9+().\s-]{8,20}$/.test(contactPhone.trim())) nextErrors.contactPhone = 'Số điện thoại phải có từ 8 đến 20 ký tự hợp lệ.';
    if (Object.keys(nextErrors).length) {
      setFieldErrors(nextErrors);
      setError('Vui lòng kiểm tra lại thông tin liên hệ.');
      return;
    }
    setFieldErrors({});

    if (
      !Number.isInteger(normalizedGuestCount) ||
      normalizedGuestCount < 1
    ) {
      setError('Số lượng khách phải từ 1 người trở lên.');
      return;
    }

    const availableSlots = departure?.availableSlots;

    if (
      availableSlots !== undefined &&
      availableSlots !== null &&
      normalizedGuestCount > Number(availableSlots)
    ) {
      setError(
        `Số lượng khách không được vượt quá ${availableSlots} người còn trống.`,
      );
      return;
    }

    try {
      setSubmitting(true);
      setError('');

      const booking = await createBookingApi({
        tourDepartureId: Number(departure.id),
        guestCount: normalizedGuestCount,
        contactName: contactName.trim(),
        contactEmail: contactEmail.trim(),
        contactPhone: contactPhone.trim(),
        specialRequest: specialRequest.trim() || undefined,
      });

      const bookingData = booking?.booking || booking;

      navigate(`/payment/${bookingData.id}`, {
        state: {
          tourTitle: tour.title,
          companyName: tour.companyName,
          departureDate: departure.departureDate,
        },
      });
    } catch (requestError) {
      setError(
        requestError.response?.status === 409
          ? 'Lịch khởi hành hoặc số chỗ còn lại đã thay đổi. Vui lòng quay lại chọn lịch và kiểm tra số chỗ mới.'
          : requestError.response?.data?.message ||
          'Không thể tạo booking. Vui lòng thử lại.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <main className="page-container">
        <div className="empty-state">
          <h1>Đăng nhập để đặt tour</h1>
          <p>
            Bạn cần đăng nhập tài khoản khách hàng trước khi
            đặt tour.
          </p>

          <Link to="/auth" className="primary-button">
            Đăng nhập
          </Link>
        </div>
      </main>
    );
  }

  if (loading) {
    return (
      <main className="page-container">
        <div className="page-loading">
          Đang tải thông tin đặt tour...
        </div>
      </main>
    );
  }

  if (error && (!tour || !departure)) {
    return (
      <main className="page-container">
        <div className="error-state">
          <h1>Không thể đặt tour</h1>
          <p>{error}</p>

          <Link to={`/tours/${companySlug}/${tourSlug}`}>
            Quay lại tour
          </Link>
        </div>
      </main>
    );
  }

  const totalPreview =
    Number(departure?.pricePerPerson || 0) *
    Number(guestCount || 1);

  return (
    <main className="page-container booking-page">
      <nav className="booking-breadcrumb" aria-label="Đường dẫn">
        <Link to="/explore">Khám phá</Link><span>/</span>
        <Link to={`/tours/${companySlug}/${tourSlug}`}>{tour?.title}</Link><span>/</span>
        <span aria-current="page">Đặt tour</span>
      </nav>

      <div className="booking-progress" aria-label="Tiến trình đặt tour">
        <div className="is-complete"><span>1</span><strong>Chọn tour</strong></div>
        <i />
        <div className="is-active"><span>2</span><strong>Thông tin đặt chỗ</strong></div>
        <i />
        <div><span>3</span><strong>Thanh toán</strong></div>
      </div>

      <div className="booking-layout">
        <section className="booking-form-section">
          <div className="section-heading">
            <span className="section-eyebrow">BOOKING</span>
            <h1>Thông tin đặt tour</h1>
            <p>
              Điền thông tin liên hệ để hoàn tất yêu cầu đặt
              tour.
            </p>
          </div>

          {error && (
            <div className="form-error" role="alert">
              {error}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="booking-form"
            noValidate
            aria-busy={submitting}
          >
            <div className="booking-form-grid">
            <label>
              Họ và tên <em>*</em>
              <input
                type="text"
                value={contactName}
                onChange={(event) =>
                  setContactName(event.target.value)
                }
                required
                disabled={submitting}
                aria-invalid={Boolean(fieldErrors.contactName)}
                placeholder="Nguyễn Văn A"
              />
              {fieldErrors.contactName && <small className="field-error">{fieldErrors.contactName}</small>}
            </label>

            <label>
              Email <em>*</em>
              <input
                type="email"
                value={contactEmail}
                onChange={(event) =>
                  setContactEmail(event.target.value)
                }
                required
                disabled={submitting}
                aria-invalid={Boolean(fieldErrors.contactEmail)}
                placeholder="email@example.com"
              />
              {fieldErrors.contactEmail && <small className="field-error">{fieldErrors.contactEmail}</small>}
            </label>

            <label>
              Số điện thoại <em>*</em>
              <input
                type="tel"
                value={contactPhone}
                onChange={(event) =>
                  setContactPhone(event.target.value)
                }
                required
                disabled={submitting}
                aria-invalid={Boolean(fieldErrors.contactPhone)}
                placeholder="0901234567"
              />
              {fieldErrors.contactPhone && <small className="field-error">{fieldErrors.contactPhone}</small>}
            </label>

            <label>
              Số lượng khách
              <input
                type="number"
                min="1"
                max={departure?.availableSlots ?? undefined}
                value={guestCount}
                onChange={(event) =>
                  setGuestCount(
                    Math.max(
                      1,
                      Number(event.target.value) || 1,
                    ),
                  )
                }
                required
                disabled={submitting}
              />
            </label>

            <label className="full">
              Yêu cầu đặc biệt
              <textarea
                value={specialRequest}
                onChange={(event) =>
                  setSpecialRequest(event.target.value)
                }
                rows="4"
                disabled={submitting}
                placeholder="Ví dụ: yêu cầu ăn chay, ghi chú..."
              />
            </label>
            </div>

            <div className="booking-assurance">
              <ShieldCheck size={20} />
              <span>Thông tin được dùng để xác nhận booking và không làm thay đổi giá lịch khởi hành.</span>
            </div>

            <button
              type="submit"
              className="primary-button booking-submit"
              disabled={submitting || !isBookableDeparture(departure)}
            >
              {submitting ? (
                <>
                  <LoaderCircle
                    size={18}
                    className="spin"
                  />
                  Đang tạo booking...
                </>
              ) : (
                <>Tiếp tục thanh toán <ArrowRight size={18} /></>
              )}
            </button>
          </form>
        </section>

        <aside className="booking-summary">
          <div className="booking-summary-image">
            {tour?.primaryImageUrl && (
              <img src={tour.primaryImageUrl} alt={`Ảnh tour ${tour.title}`} />
            )}
            <span>{tour?.travelStyle || 'TOUR'}</span>
          </div>

          <h2>{tour?.title}</h2>

          <div className="booking-summary-item">
            <MapPin size={18} />
            <span>
              {tour?.destinationName || 'Chưa xác định'}
            </span>
          </div>

          <div className="booking-summary-item">
            <CalendarDays size={18} />
            <span>
              {formatDate(departure?.departureDate)}
            </span>
          </div>

          <div className="booking-summary-item">
            <Users size={18} />
            <span>
              {guestCount} khách
              {departure?.availableSlots !== null &&
                departure?.availableSlots !== undefined
                ? ` · Còn ${departure.availableSlots} chỗ`
                : ''}
            </span>
          </div>

          <div className="booking-summary-price">
            <div><span>Đơn giá</span><strong>{formatPrice(departure?.pricePerPerson)}</strong></div>
            <div><span>Số khách</span><strong>× {guestCount}</strong></div>
            <div className="total"><span>Tổng thanh toán</span><strong>{formatPrice(totalPreview)}</strong></div>
          </div>

          <p className="booking-note">
            Giá cuối cùng được backend xác định theo lịch
            khởi hành hiện tại.
          </p>
        </aside>
      </div>
    </main>
  );
}
