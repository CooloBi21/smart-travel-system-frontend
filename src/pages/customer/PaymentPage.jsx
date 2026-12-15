import { useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Landmark,
  LockKeyhole,
  LoaderCircle,
  RefreshCw,
} from 'lucide-react';
import { getBookingApi } from '../../api/bookings.api';
import {
  createPaymentApi,
  createVnpayPaymentApi,
  reconcileVnpayPaymentApi,
  simulatePaymentApi,
} from '../../api/payments.api';
import './customer-pages.css';

function formatPrice(value) {
  return `${new Intl.NumberFormat('vi-VN').format(
    Number(value || 0),
  )} ₫`;
}

function formatDate(value) {
  if (!value) {
    return null;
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

function getDeparturePaymentError(departureState) {
  switch (departureState) {
    case 'past':
      return 'Lịch khởi hành đã qua, không thể thanh toán.';
    case 'invalid':
      return 'Ngày khởi hành không hợp lệ, không thể thanh toán.';
    case 'missing':
      return 'Không xác minh được ngày khởi hành, không thể thanh toán.';
    default:
      return '';
  }
}

function formatBookingStatus(status) {
  const statusMap = {
    PENDING: 'Chờ thanh toán',
    CONFIRMED: 'Đã xác nhận',
    CANCELLED: 'Đã hủy',
    COMPLETED: 'Hoàn thành',
  };

  return statusMap[status] || status || 'Chưa xác định';
}

function formatPaymentStatus(status) {
  const statusMap = {
    PENDING: 'Đang chờ thanh toán',
    SUCCESS: 'Đã thanh toán',
    FAILED: 'Thất bại',
    CANCELLED: 'Đã hủy',
  };

  return statusMap[status] || status || 'Chưa có dữ liệu thanh toán';
}

function formatPaymentMethod(method) {
  const methods = {
    VNPAY: 'VNPay Sandbox',
    SIMULATED: 'Thanh toán mô phỏng (SIMULATED)',
  };

  return methods[method] || method;
}

export default function PaymentPage() {
  const { bookingId } = useParams();
  const [searchParams] = useSearchParams();
  const vnpayReturn = searchParams.get('vnpay');

  const [booking, setBooking] = useState(null);
  const [payment, setPayment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [verificationMessage, setVerificationMessage] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [selectedMethod, setSelectedMethod] = useState('SIMULATED');
  const autoReconciledPaymentRef = useRef(null);
  const success = payment?.status === 'SUCCESS' && booking?.status === 'CONFIRMED';
  const ipnOnlyTestPayment = payment?.transactionReference?.startsWith('VNPT') === true;

  useEffect(() => {
    let cancelled = false;

    const loadBooking = async () => {
      try {
        setLoading(true);
        setError('');

        const response = await getBookingApi(bookingId);

        if (cancelled) {
          return;
        }

        const bookingData =
          response?.booking || response;
        setBooking(bookingData);
        setPayment(bookingData?.payment || null);
        if (bookingData?.payment?.paymentMethod === 'VNPAY' && bookingData.payment.status === 'PENDING') {
          setSelectedMethod('VNPAY');
        }

      } catch (requestError) {
        if (cancelled) {
          return;
        }

        setError(
          requestError.response?.data?.message ||
            'Không thể tải thông tin booking.',
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadBooking();

    return () => {
      cancelled = true;
    };
  }, [bookingId, reloadKey]);

  useEffect(() => {
    if (
      payment?.status !== 'PENDING' ||
      payment?.paymentMethod !== 'VNPAY' ||
      ipnOnlyTestPayment ||
      autoReconciledPaymentRef.current === payment.id
    ) {
      return undefined;
    }

    autoReconciledPaymentRef.current = payment.id;
    let cancelled = false;
    const reconcileAfterReturn = async () => {
      setProcessing(true);
      setError('');
      setVerificationMessage('Đang xác minh thanh toán với VNPay...');

      try {
        const result = await reconcileVnpayPaymentApi(payment.id);
        if (cancelled) return;
        setVerificationMessage(result?.payment?.status === 'SUCCESS' ? '' : 'Thanh toán chưa có kết quả cuối. Vui lòng thử lại sau 5 phút.');
      } catch (requestError) {
        if (cancelled) return;
        setVerificationMessage(requestError.response?.status === 429
          ? 'Vừa đối soát thanh toán. Vui lòng thử lại sau 5 phút.'
          : 'Chưa thể xác minh thanh toán. Giao dịch vẫn được giữ để đối soát lại sau.');
      } finally {
        if (!cancelled) {
          setProcessing(false);
          setReloadKey((value) => value + 1);
        }
      }
    };

    reconcileAfterReturn();

    return () => {
      cancelled = true;
    };
  }, [payment?.id, payment?.paymentMethod, payment?.status, ipnOnlyTestPayment]);

  const handlePayment = async () => {
    if (!booking || processing) {
      return;
    }

    if (booking.status !== 'PENDING') {
      setError('Booking này không còn ở trạng thái chờ thanh toán.');
      return;
    }

    const departureState = getDeparturePaymentState(
      booking.departureDate,
    );
    const departureError =
      getDeparturePaymentError(departureState);

    if (departureError) {
      setError(departureError);
      return;
    }

    try {
      setProcessing(true);
      setError('');

      let pendingPayment = booking.payment;
      if (!(pendingPayment?.paymentMethod === 'SIMULATED' && pendingPayment?.status === 'PENDING')) {
        const response = await createPaymentApi({ bookingId: Number(booking.id) });
        pendingPayment = response?.payment || response;
      }
      if (!pendingPayment?.id || pendingPayment.paymentMethod !== 'SIMULATED' || pendingPayment.status !== 'PENDING') {
        throw new Error('Backend không trả về payment mô phỏng đang chờ hợp lệ.');
      }

      const paidPayment = await simulatePaymentApi(pendingPayment.id, 'SUCCESS');
      if (paidPayment?.status !== 'SUCCESS' || paidPayment?.paymentMethod !== 'SIMULATED') {
        throw new Error('Backend chưa xác nhận thanh toán mô phỏng thành công.');
      }

      const response = await getBookingApi(booking.id);
      const confirmedBooking = response?.booking || response;
      if (confirmedBooking?.status !== 'CONFIRMED' || confirmedBooking?.payment?.status !== 'SUCCESS') {
        throw new Error('Backend chưa xác nhận đồng thời payment và booking. Vui lòng tải lại để kiểm tra.');
      }
      setBooking(confirmedBooking);
      setPayment(confirmedBooking.payment);

    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          requestError.message ||
          'Thanh toán thất bại. Vui lòng thử lại.',
      );
      setReloadKey((value) => value + 1);
    } finally {
      setProcessing(false);
    }
  };

  const handleVnpayPayment = async () => {
    if (!booking || processing) return;
    if (booking.status !== 'PENDING') {
      setError('Booking này không còn ở trạng thái chờ thanh toán.');
      return;
    }
    const departureError = getDeparturePaymentError(getDeparturePaymentState(booking.departureDate));
    if (departureError) {
      setError(departureError);
      return;
    }

    try {
      setProcessing(true);
      setError('');
      const response = await createVnpayPaymentApi({ bookingId: Number(booking.id) });
      const paymentData = response?.payment || response;
      const paymentUrl = response?.paymentUrl;
      if (!paymentData?.id || paymentData.paymentMethod !== 'VNPAY' || paymentData.status !== 'PENDING' || !paymentUrl) {
        throw new Error('Backend chưa trả về giao dịch VNPay TEST đang chờ hợp lệ.');
      }
      const destination = new URL(paymentUrl);
      if (destination.protocol !== 'https:') {
        throw new Error('Địa chỉ cổng VNPay TEST không an toàn; không chuyển hướng.');
      }
      window.location.assign(destination.toString());
    } catch (requestError) {
      setError(
        requestError.response?.data?.message || requestError.message ||
          'Không thể khởi tạo thanh toán VNPay TEST.',
      );
      setReloadKey((value) => value + 1);
      setProcessing(false);
    }
  };

  const handleReconcile = async () => {
    if (!payment?.id || processing) return;
    try {
      setProcessing(true);
      setError('');
      setVerificationMessage('Đang xác minh thanh toán với VNPay...');
      const result = await reconcileVnpayPaymentApi(payment.id);
      if (result?.payment) {
        setPayment(result.payment);
      }
      setVerificationMessage(
        result?.payment?.status === 'SUCCESS'
          ? ''
          : 'Thanh toán chưa có kết quả cuối. Bạn có thể đối soát lại sau.',
      );
      setReloadKey((value) => value + 1);
    } catch (requestError) {
      setVerificationMessage(
        requestError.response?.data?.message === 'VNPay returned an incomplete QueryDR response.'
          ? 'VNPay trả về thông tin đối soát chưa đầy đủ. Thanh toán vẫn đang chờ xác minh; vui lòng liên hệ người quản trị.'
          : requestError.response?.data?.message ||
          'Chưa thể xác minh thanh toán. Giao dịch vẫn được giữ để đối soát lại.',
      );
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <main className="page-container payment-page">
        <div className="payment-skeleton" aria-label="Đang tải thông tin thanh toán">
          <span /><span /><span /><span />
        </div>
      </main>
    );
  }

  if (error && !booking) {
    return (
      <main className="page-container">
        <div className="error-state">
          <h1>Không thể tải booking</h1>
          <p>{error}</p>

          <button type="button" className="secondary-button" onClick={() => setReloadKey((value) => value + 1)}>
            <RefreshCw size={16} /> Thử lại
          </button>

          <Link to="/my-bookings">
            Xem lịch sử booking
          </Link>
        </div>
      </main>
    );
  }

  if (!booking) {
    return (
      <main className="page-container">
        <div className="empty-state">
          <h1>Không tìm thấy booking</h1>
        </div>
      </main>
    );
  }

  const unavailableValue = 'Chưa có trong dữ liệu booking';
  const tourName = booking.tourTitle || unavailableValue;
  const companyName = booking.companyName || unavailableValue;
  const departureDate =
    formatDate(booking.departureDate) || unavailableValue;
  const departurePaymentState =
    getDeparturePaymentState(booking.departureDate);
  const departurePaymentError =
    booking.status === 'PENDING'
      ? getDeparturePaymentError(departurePaymentState)
      : '';
  const bookingDetails = [
    { label: 'Tour', value: tourName },
    { label: 'Công ty', value: companyName },
    { label: 'Ngày khởi hành', value: departureDate },
    { label: 'Số khách', value: booking.guestCount },
    { label: 'Tổng tiền', value: formatPrice(booking.totalAmount) },
    { label: 'Ngày tạo booking', value: formatDate(booking.createdAt) },
  ];
  const paymentSucceeded = payment?.status === 'SUCCESS';
  const amountPaid = payment
    ? formatPrice(paymentSucceeded ? payment.amount : 0)
    : 'Chưa có dữ liệu thanh toán';
  const paymentMethod = payment?.paymentMethod
    ? formatPaymentMethod(payment.paymentMethod)
    : unavailableValue;
  const paidAt = formatDate(payment?.paidAt) || unavailableValue;
  const paymentStatusClass = payment?.status
    ? `payment-state-${payment.status.toLowerCase()}`
    : 'payment-state-empty';

  return (
    <main className="page-container payment-page">
      <nav className="booking-breadcrumb" aria-label="Đường dẫn">
        <Link to="/my-bookings"><ArrowLeft size={15} /> Lịch sử booking</Link><span>/</span>
        <span aria-current="page">Thanh toán booking #{booking.id}</span>
      </nav>

      <div className="booking-progress" aria-label="Tiến trình đặt tour">
        <div className="is-complete"><span>1</span><strong>Chọn tour</strong></div><i />
        <div className="is-complete"><span>2</span><strong>Thông tin đặt chỗ</strong></div><i />
        <div className="is-active"><span>3</span><strong>Thanh toán</strong></div>
      </div>

      {booking.historicalDataSource === 'LEGACY_LIVE' && (
        <p className="historical-data-note historical-data-note--page">
          Booking cũ: tên tour, công ty và ngày khởi hành đang được tham chiếu từ dữ liệu hiện tại.
        </p>
      )}

      <div className="payment-layout">
        <section className="payment-main">
          {success ? (
            <div className="payment-success">
              <CheckCircle2
                size={64}
                className="payment-success-icon"
              />

              <h1>Thanh toán thành công</h1>

              <p>
                Booking của bạn đã được xác nhận.
              </p>

              <div className="payment-success-details">
                <div className="payment-success-status">
                  <span>Mã booking</span>
                  <strong>#{booking.id}</strong>
                </div>

                {bookingDetails.map(({ label, value }) => (
                    <div
                      className="payment-success-status"
                      key={label}
                    >
                      <span>{label}</span>
                      <strong>{value}</strong>
                    </div>
                  ))}

                <div className="payment-success-status">
                  <span>Số tiền đã trả</span>
                  <strong>{amountPaid}</strong>
                </div>

                <div className="payment-success-status">
                  <span>Phương thức thanh toán</span>
                  <strong>{paymentMethod}</strong>
                </div>

                <div className="payment-success-status">
                  <span>Ngày thanh toán</span>
                  <strong>{paidAt}</strong>
                </div>

                <div className="payment-success-status">
                  <span>Trạng thái booking</span>
                  <strong>
                    {formatBookingStatus(booking.status)}
                  </strong>
                </div>

                <div className="payment-success-status">
                  <span>Trạng thái thanh toán</span>
                  <strong>
                    {payment
                      ? formatPaymentStatus(payment.status)
                      : 'Chưa có dữ liệu thanh toán'}
                  </strong>
                </div>
              </div>

              <Link
                to="/my-bookings"
                className="primary-button"
              >
                Xem đặt chỗ của tôi <ArrowRight size={17} />
              </Link>
            </div>
          ) : booking.status === 'CONFIRMED' ? (
            <div className="payment-unverified">
              <h1>Booking đã được xác nhận</h1>
              <p>
                Chưa có dữ liệu payment để xác minh việc thanh toán.
              </p>
              <div className="payment-success-status">
                <span>Trạng thái booking</span>
                <strong>
                  {formatBookingStatus(booking.status)}
                </strong>
              </div>

              <div className="payment-success-status">
                <span>Trạng thái thanh toán</span>
                <strong>
                  {payment
                    ? formatPaymentStatus(payment.status)
                    : 'Chưa có dữ liệu thanh toán'}
                </strong>
              </div>

              <Link
                to="/my-bookings"
                className="primary-button"
              >
                Xem lịch sử booking
              </Link>
            </div>
          ) : departurePaymentError && !(payment?.paymentMethod === 'VNPAY' && payment?.status === 'PENDING') ? (
            <div className="payment-unverified">
              <h1>Không thể thanh toán booking</h1>
              <p>{departurePaymentError}</p>

              <Link
                to="/my-bookings"
                className="primary-button"
              >
                Xem lịch sử booking
              </Link>
            </div>
          ) : booking.status !== 'PENDING' ? (
            <div className="payment-unverified">
              <h1>Booking không thể thanh toán</h1>
              <p>
                Booking này không còn ở trạng thái chờ thanh toán.
              </p>

              <Link
                to="/my-bookings"
                className="primary-button"
              >
                Xem lịch sử booking
              </Link>
            </div>
          ) : (
            <>
              <div className="section-heading">
                <span className="section-eyebrow">
                  PAYMENT
                </span>

                <h1>Thanh toán</h1>

                <p>
                  Kiểm tra thông tin trước khi xác nhận
                  thanh toán.
                </p>
              </div>

              {error && (
                <div className="form-error" role="alert">
                  {error}
                </div>
              )}

              {payment && (
                <div className={`payment-state-banner ${paymentStatusClass}`} role="status">
                  <span>Trạng thái thanh toán</span>
                  <strong>{formatPaymentStatus(payment.status)}</strong>
                  {payment.status === 'FAILED' && (
                    <small>Giao dịch trước chưa thành công. Bạn có thể bắt đầu lại khi booking vẫn còn hợp lệ.</small>
                  )}
                  {payment.status === 'CANCELLED' && (
                    <small>Giao dịch trước đã hủy. Booking chưa được ghi nhận là đã thanh toán.</small>
                  )}
                </div>
              )}

              {vnpayReturn === 'pending-confirmation' && (
                <div className="payment-demo-note" role="status">
                  <RefreshCw size={15} className="spin" />
                  VNPay đã chuyển bạn về STS. Hệ thống đang chờ IPN xác nhận từ backend.
                </div>
              )}

              {vnpayReturn === 'failed' && payment?.status === 'PENDING' && (
                <div className="payment-demo-note" role="status">
                  Kết quả trả về chưa được dùng để kết luận giao dịch. STS đang xác minh lại với VNPay.
                </div>
              )}

              {verificationMessage && (
                <div className="payment-demo-note" role="status">
                  <RefreshCw size={15} className={processing ? 'spin' : ''} />
                  {verificationMessage}
                </div>
              )}

              <div className="payment-method-section">
                <h2>Phương thức thanh toán</h2>
                <div className="payment-method-options">
                  <label className={`payment-method-option ${selectedMethod === 'VNPAY' ? 'selected' : ''}`}>
                    <input type="radio" name="payment-method" value="VNPAY" checked={selectedMethod === 'VNPAY'} onChange={() => setSelectedMethod('VNPAY')} disabled={processing || payment?.status === 'PENDING'} />
                    <span className="payment-method-icon"><Landmark size={22} /></span>
                    <span className="payment-method-copy">
                      <strong>VNPay TEST</strong>
                      <span>Thanh toán thử nghiệm qua merchant TEST, không dùng tiền thật.</span>
                    </span>
                  </label>
                  <label className={`payment-method-option ${selectedMethod === 'SIMULATED' ? 'selected' : ''}`}>
                    <input type="radio" name="payment-method" value="SIMULATED" checked={selectedMethod === 'SIMULATED'} onChange={() => setSelectedMethod('SIMULATED')} disabled={processing || payment?.status === 'PENDING'} />
                    <span className="payment-method-icon"><Landmark size={22} /></span>
                    <span className="payment-method-copy">
                      <strong>Thanh toán mô phỏng (SIMULATED)</strong>
                      <span>Hoàn tất mô phỏng trong STS; không phát sinh giao dịch thật.</span>
                    </span>
                  </label>
                  <div className="payment-demo-note" role="note">Website phục vụ demo đồ án. Cả VNPay TEST và SIMULATED đều không phải thanh toán tiền thật.</div>
                </div>
                <p className="payment-demo-note payment-sandbox-note"><LockKeyhole size={15} /> Chỉ xác nhận thành công sau khi Backend ghi nhận payment và booking.</p>
              </div>

              {payment?.status === 'PENDING' && payment?.paymentMethod === 'VNPAY' ? (
                <div className="payment-unverified" role="status">
                  <h2>Giao dịch đang đối soát</h2>
                  <p>STS đã ghi nhận Payment #{payment.id}. Không tạo thêm giao dịch trong khi VNPay đang được xác minh.</p>
                  {ipnOnlyTestPayment && (
                    <p>Merchant TEST này chờ IPN có chữ ký; QueryDR chưa được cấu hình. Có thể tải lại để cập nhật trạng thái.</p>
                  )}
                  {error && <div className="form-error">{error}</div>}
                  {ipnOnlyTestPayment ? (
                    <button type="button" className="primary-button payment-button" onClick={() => setReloadKey((value) => value + 1)} disabled={processing}>
                      <RefreshCw size={18} /> Tải lại trạng thái
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="primary-button payment-button"
                      onClick={handleReconcile}
                      disabled={processing}
                    >
                      {processing ? <><LoaderCircle size={18} className="spin" /> Đang đối soát...</> : <><RefreshCw size={18} /> Đối soát lại với VNPay</>}
                    </button>
                  )}
                </div>
              ) : <button
                type="button"
                className="primary-button payment-button"
                onClick={selectedMethod === 'VNPAY' ? handleVnpayPayment : handlePayment}
                disabled={processing}
              >
                {processing ? (
                  <>
                    <LoaderCircle
                      size={18}
                      className="spin"
                    />
                    {selectedMethod === 'VNPAY' ? 'Đang kết nối VNPay TEST...' : 'Đang xác nhận thanh toán mô phỏng...'}
                  </>
                ) : (
                  `${selectedMethod === 'VNPAY' ? 'Tiếp tục tới VNPay TEST' : 'Xác nhận thanh toán mô phỏng'} — ${formatPrice(booking.totalAmount)}`
                )}
              </button>}
            </>
          )}
        </section>

        <aside className="payment-summary">
          <div className="payment-summary-heading">
            <span>BOOKING #{booking.id}</span>
            <h2>Tóm tắt thanh toán</h2>
          </div>

          <div className="summary-row">
            <span>Mã booking</span>
            <strong>#{booking.id}</strong>
          </div>

          {bookingDetails.map(({ label, value }) => (
            <div
              className={`summary-row ${
                label === 'Tổng tiền' ? 'total' : ''
              }`}
              key={label}
            >
              <span>{label}</span>
              <strong>{value}</strong>
            </div>
          ))}

          <div className="summary-row">
            <span>Trạng thái booking</span>
            <strong>{formatBookingStatus(booking.status)}</strong>
          </div>

          {payment && (
            <div className={`summary-payment ${paymentStatusClass}`}>
              <span>Trạng thái thanh toán</span>
              <strong>{formatPaymentStatus(payment.status)}</strong>
            </div>
          )}

          {payment && (
            <div className="summary-payment">
              <span>Payment ID</span>
              <strong>#{payment.id}</strong>
            </div>
          )}

          {payment && (
            <div className="summary-payment">
              <span>Phương thức thanh toán</span>
              <strong>{paymentMethod}</strong>
            </div>
          )}

          {payment?.paidAt && (
            <div className="summary-payment">
              <span>Ngày thanh toán</span>
              <strong>{paidAt}</strong>
            </div>
          )}
        </aside>
      </div>
    </main>
  );
}
