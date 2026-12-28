import { useCallback, useEffect, useMemo, useState } from 'react';
import useTravelStyles from '../../hooks/useTravelStyles';
import { Link, useParams } from 'react-router-dom';
import FavoriteButton from '../../components/customer/FavoriteButton';
import { getPublicTourReviewsApi } from '../../api/reviews.api';
import { recordBehaviorApi } from '../../api/behavior.api';
import { useAuth } from '../../context/useAuth';
import {
  ArrowLeft, ArrowRight, Building2, CalendarDays, Check, Clock3, Compass,
  Image as ImageIcon, Maximize2, MapPin, ShieldCheck, Sparkles, Star, Users, X,
} from 'lucide-react';
import {
  getPublicDeparturesApi,
  getPublicTourApi,
  getPublicTourItineraryApi,
  getPublicTourServicesApi,
  getPublicTourImagesApi,
} from '../../api/tours.api';
import './customer-pages.css';

function formatPrice(value) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) {
    return 'Chưa có giá';
  }
  return `${new Intl.NumberFormat('vi-VN').format(Number(value))} đ`;
}

function formatDate(value) {
  const date = new Date(value);
  if (!value || !Number.isFinite(date.getTime())) return 'Ngày không hợp lệ';
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Asia/Ho_Chi_Minh',
  }).format(date);
}

function isBookableDeparture(departure) {
  const departureTime = new Date(departure.departureDate).getTime();
  const hasCapacity = departure.availableSlots !== null && departure.availableSlots !== undefined &&
    Number.isFinite(Number(departure.availableSlots)) && Number(departure.availableSlots) > 0;
  return departure.status === 'SCHEDULED' &&
    Number.isFinite(departureTime) && departureTime > Date.now() && hasCapacity;
}

function normalizeDepartures(response) {
  const data = response?.departures || response || [];
  return Array.isArray(data) ? data.filter(isBookableDeparture) : [];
}

function getTourImages(values) {
  if (!Array.isArray(values)) return [];
  return values
    .map((image) => typeof image === 'string' ? { imageUrl: image, altText: '' } : image)
    .filter((image) => image?.imageUrl);
}

function TourGallery({ images, title, destination, error, onRetry }) {
  const [activeImage, setActiveImage] = useState(0);
  const [failedImages, setFailedImages] = useState(() => new Set());
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const safeImageIndex = activeImage < images.length ? activeImage : 0;
  const image = images[safeImageIndex];
  const imageUrl = image?.imageUrl;
  const showImage = imageUrl && !failedImages.has(imageUrl);

  useEffect(() => {
    if (!lightboxOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setLightboxOpen(false);
      if (event.key === 'ArrowRight') setActiveImage((current) => (current + 1) % images.length);
      if (event.key === 'ArrowLeft') setActiveImage((current) => (current - 1 + images.length) % images.length);
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [images.length, lightboxOpen]);

  const markImageFailed = (url) => {
    setFailedImages((current) => new Set(current).add(url));
  };

  return (
    <section className="tour-gallery" aria-label="Hình ảnh tour">
      <div className="tour-gallery-main">
        {showImage ? (
          <>
            <img src={imageUrl} alt={image.altText || `${title} - ảnh ${safeImageIndex + 1}`} loading="eager" onError={() => markImageFailed(imageUrl)} />
            <button type="button" className="tour-gallery-expand" onClick={() => setLightboxOpen(true)} aria-label="Xem ảnh toàn màn hình" title="Xem ảnh lớn"><Maximize2 size={18} /></button>
          </>
        ) : (
          <div className="tour-gallery-placeholder">
            <ImageIcon size={48} strokeWidth={1.4} />
            <strong>{destination || 'Hành trình STS'}</strong>
            <span>{error || 'Tour chưa có hình ảnh được công bố'}</span>
            {error && <button type="button" onClick={onRetry}>Thử lại</button>}
          </div>
        )}
      </div>

      {images.length > 1 && (
        <div className="tour-gallery-thumbnails" aria-label="Chọn ảnh tour">
          {images.map((item, index) => (
            <button type="button" key={`${item.imageUrl}-${index}`} className={index === activeImage ? 'is-active' : ''} onClick={() => setActiveImage(index)} aria-label={`Xem ảnh ${index + 1}`} aria-pressed={index === activeImage}>
              {!failedImages.has(item.imageUrl)
                ? <img src={item.imageUrl} alt={item.altText || ''} loading="lazy" onError={() => markImageFailed(item.imageUrl)} />
                : <ImageIcon size={20} />}
            </button>
          ))}
        </div>
      )}

      {lightboxOpen && showImage && (
        <div className="tour-gallery-lightbox" role="dialog" aria-modal="true" aria-label="Ảnh tour kích thước lớn">
          <button type="button" onClick={() => setLightboxOpen(false)} aria-label="Đóng ảnh lớn"><X size={24} /></button>
          <img src={imageUrl} alt={image.altText || `${title} - ảnh ${safeImageIndex + 1}`} />
          <span>{safeImageIndex + 1} / {images.length}</span>
        </div>
      )}
    </section>
  );
}

function EmptyTab({ title, description }) {
  return (
    <div className="customer-state tour-tab-empty">
      <Compass size={28} />
      <strong>{title}</strong>
      <p>{description}</p>
    </div>
  );
}

export default function TourDetailPage() {
  const { user, isAuthenticated } = useAuth();
  const { label: styleLabel } = useTravelStyles();
  const { companySlug, tourSlug } = useParams();
  const [tour, setTour] = useState(null);
  const [departures, setDepartures] = useState([]);
  const [selectedDepartureId, setSelectedDepartureId] = useState('');
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notFound, setNotFound] = useState(false);
  const [departureLoading, setDepartureLoading] = useState(true);
  const [departureError, setDepartureError] = useState('');
  const [itinerary, setItinerary] = useState([]);
  const [itineraryError, setItineraryError] = useState('');
  const [services, setServices] = useState([]);
  const [servicesError, setServicesError] = useState('');
  const [tourImages, setTourImages] = useState([]);
  const [imagesError, setImagesError] = useState('');
  const [reviewData, setReviewData] = useState(null);
  const [reviewsError, setReviewsError] = useState('');

  useEffect(() => {
    if (isAuthenticated && user?.roleCode === 'CUSTOMER' && tour?.id && tour.slug === tourSlug) {
      recordBehaviorApi('VIEW', tour.id).catch(() => {});
    }
  }, [isAuthenticated, user?.id, user?.roleCode, tour?.id, tour?.slug, tourSlug]);

  const fetchPage = useCallback(() => Promise.allSettled([
      getPublicTourApi(companySlug, tourSlug),
      getPublicDeparturesApi(companySlug, tourSlug),
      getPublicTourItineraryApi(companySlug, tourSlug),
      getPublicTourServicesApi(companySlug, tourSlug),
      getPublicTourImagesApi(companySlug, tourSlug),
      getPublicTourReviewsApi(companySlug, tourSlug),
    ]), [companySlug, tourSlug]);

  const applyResults = useCallback((results) => {
    const [tourResult, departureResult, itineraryResult, servicesResult, imagesResult, reviewsResult] = results;

    if (reviewsResult.status === 'fulfilled') {
      setReviewData(reviewsResult.value);
      setReviewsError('');
    } else {
      setReviewData(null);
      setReviewsError('Không thể tải đánh giá. Vui lòng thử lại.');
    }

    if (tourResult.status === 'fulfilled') {
      setTour(tourResult.value?.tour || tourResult.value);
    } else {
      setTour(null);
      setError(tourResult.reason.response?.data?.message || 'Không thể tải thông tin tour.');
      setNotFound(tourResult.reason.response?.status === 404);
    }

    if (departureResult.status === 'fulfilled') {
      const bookable = normalizeDepartures(departureResult.value);
      setDepartures(bookable);
      setSelectedDepartureId(bookable[0] ? String(bookable[0].id) : '');
    } else {
      setDepartures([]);
      setSelectedDepartureId('');
      setDepartureError(departureResult.reason.response?.data?.message || 'Không thể tải lịch khởi hành.');
    }

    if (itineraryResult.status === 'fulfilled') {
      setItinerary(Array.isArray(itineraryResult.value) ? itineraryResult.value : []);
    } else {
      setItinerary([]);
      setItineraryError(itineraryResult.reason.response?.data?.message || 'Không thể tải lịch trình tour.');
    }

    if (servicesResult.status === 'fulfilled') {
      setServices(Array.isArray(servicesResult.value) ? servicesResult.value : []);
    } else {
      setServices([]);
      setServicesError(servicesResult.reason.response?.data?.message || 'Không thể tải dịch vụ tour.');
    }

    if (imagesResult.status === 'fulfilled') {
      setTourImages(Array.isArray(imagesResult.value) ? imagesResult.value : []);
    } else {
      setTourImages([]);
      setImagesError(imagesResult.reason.response?.data?.message || 'Không thể tải hình ảnh tour.');
    }

    setDepartureLoading(false);
    setLoading(false);
  }, []);

  const loadPage = useCallback(async () => {
    setLoading(true);
    setError('');
    setNotFound(false);
    setDepartureError('');
    setItineraryError('');
    setServicesError('');
    setImagesError('');
    setDepartureLoading(true);
    applyResults(await fetchPage());
  }, [applyResults, fetchPage]);

  useEffect(() => {
    let cancelled = false;
    fetchPage().then((results) => {
      if (!cancelled) applyResults(results);
    });
    return () => {
      cancelled = true;
    };
  }, [applyResults, fetchPage]);

  const selectedDeparture = useMemo(
    () => departures.find((item) => String(item.id) === selectedDepartureId),
    [departures, selectedDepartureId],
  );
  const images = useMemo(() => getTourImages(tourImages), [tourImages]);
  const reviews = Array.isArray(reviewData?.items) ? reviewData.items : [];
  const tabs = [
    { id: 'overview', label: 'Tổng quan' },
    { id: 'itinerary', label: 'Lịch trình' },
    { id: 'services', label: 'Dịch vụ' },
    { id: 'reviews', label: reviewData ? `Đánh giá (${reviewData.totalReviews})` : 'Đánh giá' },
  ];

  if (loading) {
    return <main className="page-container tour-detail-page" aria-label="Đang tải tour"><div className="tour-detail-skeleton"><span /><div><i /><i /><i /></div></div></main>;
  }

  if (error || !tour) {
    return (
      <main className="page-container tour-detail-page">
        <div className="customer-state customer-state-error">
          <Compass size={34} />
          <strong>{notFound ? 'Không tìm thấy tour' : 'Chưa thể tải tour'}</strong>
          <p>{error || 'Tour này không còn khả dụng.'}</p>
          {!notFound && <button type="button" onClick={loadPage}>Thử lại</button>}
          <Link to="/explore">Quay lại khám phá</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="page-container tour-detail-page">
      <nav className="tour-breadcrumb" aria-label="Đường dẫn">
        <Link to="/">Trang chủ</Link><span>/</span><Link to="/explore">Khám phá</Link><span>/</span><span aria-current="page">{tour.title}</span>
      </nav>

      <header className="tour-detail-header">
        <div>
          {tour.travelStyle && <div className="tour-detail-overline"><span><Sparkles size={13} />{styleLabel(tour.travelStyle)}</span></div>}
          <h1>{tour.title}</h1>
          <FavoriteButton tourId={tour.id} />
          <div className="tour-detail-header-meta">
            <span><Building2 size={17} />{tour.companyName || companySlug}</span>
            <span><MapPin size={17} />{tour.destinationName || 'Chưa xác định'}</span>
            <span><Clock3 size={17} />{tour.durationDays || '--'} ngày</span>
          </div>
        </div>
        <Link to="/explore" className="tour-back-link"><ArrowLeft size={17} />Danh sách tour</Link>
      </header>

      <TourGallery images={images} title={tour.title} destination={tour.destinationName} error={imagesError} onRetry={loadPage} />

      <div className="tour-detail-layout">
        <div className="tour-detail-main">
          <div className="tour-detail-tabs" role="tablist" aria-label="Nội dung tour">
            {tabs.map((tab) => (
              <button type="button" role="tab" key={tab.id} aria-selected={activeTab === tab.id} className={activeTab === tab.id ? 'is-active' : ''} onClick={() => setActiveTab(tab.id)}>{tab.label}</button>
            ))}
          </div>

          {activeTab === 'overview' && (
            <section className="tour-overview" role="tabpanel">
              <div className="tour-content-section">
                <span className="section-eyebrow">VỀ HÀNH TRÌNH</span>
                <h2>Tổng quan tour</h2>
                <p>{tour.description || 'Doanh nghiệp chưa cập nhật mô tả cho tour này.'}</p>
              </div>
              <div className="tour-facts">
                <div><MapPin size={20} /><span>Điểm đến<strong>{tour.destinationName || 'Chưa xác định'}</strong></span></div>
                <div><Clock3 size={20} /><span>Thời lượng<strong>{tour.durationDays || '--'} ngày</strong></span></div>
                <div><Sparkles size={20} /><span>Phong cách<strong>{tour.travelStyle ? styleLabel(tour.travelStyle) : 'Chưa xác định'}</strong></span></div>
                <div><Building2 size={20} /><span>Đơn vị tổ chức<strong>{tour.companyName || companySlug}</strong></span></div>
              </div>
              {tour.cancellationPolicy && <div className="tour-cancellation-policy"><ShieldCheck size={22} /><div><strong>Chính sách hủy</strong><p>{tour.cancellationPolicy}</p></div></div>}
            </section>
          )}

          {activeTab === 'itinerary' && itineraryError && <div className="customer-state customer-state-error" role="alert"><strong>Chưa thể tải lịch trình</strong><p>{itineraryError}</p><button type="button" onClick={loadPage}>Thử lại</button></div>}
          {activeTab === 'itinerary' && !itineraryError && itinerary.length === 0 && <EmptyTab title="Chưa có lịch trình công bố" description="Doanh nghiệp chưa cung cấp lịch trình chi tiết cho tour này." />}
          {activeTab === 'itinerary' && !itineraryError && itinerary.length > 0 && (
            <section className="tour-itinerary" role="tabpanel">
              {itinerary.map((day, index) => <article key={day.id || day.dayNumber || index}><span>{day.dayNumber || index + 1}</span><div><h3>Ngày {day.dayNumber || index + 1}: {day.title}</h3><p className="tour-itinerary-description">{day.description}</p></div></article>)}
            </section>
          )}

          {activeTab === 'services' && servicesError && <div className="customer-state customer-state-error" role="alert"><strong>Dịch vụ tour chưa khả dụng</strong><p>{servicesError}</p><button type="button" onClick={loadPage}>Thử lại</button></div>}
          {activeTab === 'services' && !servicesError && services.length === 0 && <EmptyTab title="Chưa có danh sách dịch vụ" description="Doanh nghiệp chưa công bố các dịch vụ bao gồm và không bao gồm." />}
          {activeTab === 'services' && !servicesError && services.length > 0 && (
            <section className="tour-service-groups" role="tabpanel">
              {[{ included: true, title: 'Đã bao gồm trong giá' }, { included: false, title: 'Không bao gồm' }].map((group) => {
                const items = services.filter((service) => service.isIncluded === group.included);
                if (!items.length) return null;
                return <div className={group.included ? 'is-included' : 'is-excluded'} key={String(group.included)}><h3>{group.included ? <Check size={18} /> : <span aria-hidden="true">×</span>}{group.title}</h3><div className="tour-services">{items.map((service, index) => <article key={service.id || index}><Check size={18} /><div><span>{service.category?.replace('_', ' ')}</span><strong>{service.name}</strong>{service.description && <p>{service.description}</p>}</div></article>)}</div></div>;
              })}
            </section>
          )}

          {activeTab === 'reviews' && reviewsError && <div className="customer-state customer-state-error" role="alert"><p>{reviewsError}</p><button type="button" onClick={loadPage}>Thử lại</button></div>}
          {activeTab === 'reviews' && !reviewsError && reviews.length === 0 && <EmptyTab title="Chưa có đánh giá" description="Tour này chưa nhận được đánh giá công khai từ khách hàng." />}
          {activeTab === 'reviews' && !reviewsError && reviewData?.totalReviews > 0 && <p><strong>{reviewData.averageRating}/5</strong> · {reviewData.totalReviews} đánh giá</p>}
          {activeTab === 'reviews' && reviews.length > 0 && <section className="tour-public-reviews" role="tabpanel">{reviews.map((review) => <article key={review.id}><div><strong>{review.customerName || 'Khách hàng STS'}</strong><span><Star size={15} />{review.rating}/5</span></div>{review.comment && <p>{review.comment}</p>}</article>)}</section>}
        </div>

        <aside className="tour-booking-panel" aria-label="Đặt tour">
          <div className="tour-booking-card">
            <span className="section-eyebrow">LỊCH KHỞI HÀNH</span>
            <h2>Chọn chuyến đi</h2>
            {departureLoading && <div className="booking-panel-message">Đang tải lịch khởi hành...</div>}
            {!departureLoading && departureError && <div className="booking-panel-message is-error"><p>{departureError}</p><button type="button" onClick={loadPage}>Thử lại</button></div>}
            {!departureLoading && !departureError && departures.length === 0 && <div className="booking-panel-message">Chưa có lịch khởi hành tương lai còn chỗ để đặt.</div>}
            {!departureLoading && !departureError && departures.length > 0 && (
              <>
                <label className="tour-departure-select"><span>Ngày khởi hành</span><select value={selectedDepartureId} onChange={(event) => setSelectedDepartureId(event.target.value)}>{departures.map((departure) => <option key={departure.id} value={departure.id}>{formatDate(departure.departureDate)} · {formatPrice(departure.pricePerPerson)}</option>)}</select></label>
                {selectedDeparture && <div className="tour-selected-departure"><div><CalendarDays size={18} /><span>Khởi hành<strong>{formatDate(selectedDeparture.departureDate)}</strong></span></div><div><Users size={18} /><span>Tình trạng<strong>Có thể đặt</strong></span></div><div><Users size={18} /><span>Số chỗ còn lại<strong>{selectedDeparture.availableSlots} chỗ</strong></span></div><div className="tour-booking-price"><span>Giá mỗi khách</span><strong>{formatPrice(selectedDeparture.pricePerPerson)}</strong></div></div>}
                {isAuthenticated && user?.roleCode!=='CUSTOMER' ? <p className="booking-panel-message" role="status">Chế độ xem trước · Tài khoản quản trị không được đặt tour thực tế.</p> : <Link to={`/tours/${companySlug}/${tourSlug}/booking?departureId=${selectedDepartureId}`} className="tour-booking-button">Đặt tour ngay <ArrowRight size={18} /></Link>}
                {(!isAuthenticated||user?.roleCode==='CUSTOMER')&&<p className="tour-booking-note"><ShieldCheck size={15} />Bạn sẽ xác nhận số khách ở bước tiếp theo.</p>}
              </>
            )}
          </div>
        </aside>
      </div>
    </main>
  );
}
