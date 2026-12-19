import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowDown,
  ArrowUp,
  FileText,
  Map,
  Image as ImageIcon,
  PackageCheck,
  Plus,
  Route,
  Save,
  Trash2,
} from 'lucide-react';
import {
  Link,
  useLocation,
  useNavigate,
  useParams,
} from 'react-router-dom';

import PageContainer from '../../components/layout/PageContainer';
import {
  createTourApi,
  getMyTourItineraryApi,
  getMyTourServicesApi,
  getMyTourApi,
  getMyTourImagesApi,
  replaceMyTourItineraryApi,
  replaceMyTourServicesApi,
  replaceMyTourImagesApi,
  updateMyTourApi,
} from '../../api/tours.api';
import {
  getCategoriesApi,
  getDestinationsApi,
} from '../../api/reference-data.api';

import './company-pages.css';
import useTravelStyles from '../../hooks/useTravelStyles';

const SERVICE_CATEGORIES = [
  { value: 'HOTEL', label: 'Khách sạn' },
  { value: 'RESTAURANT', label: 'Ăn uống' },
  { value: 'TRANSPORTATION', label: 'Di chuyển' },
  { value: 'ATTRACTION', label: 'Điểm tham quan' },
  { value: 'TOUR_GUIDE', label: 'Hướng dẫn viên' },
  { value: 'OTHER', label: 'Khác' },
];

const INITIAL_FORM = {
  destinationId: '',
  categoryId: '',
  title: '',
  slug: '',
  description: '',
  durationDays: '1',
  travelStyle: '',
  cancellationPolicy: '',
};

function createSlug(value) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export default function TourFormPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { tourId } = useParams();

  const isEditMode = Boolean(tourId);
  const { styles: travelStyles, loading: stylesLoading, error: stylesError } = useTravelStyles();
  const [originalTravelStyle, setOriginalTravelStyle] = useState('');

  const [form, setForm] = useState(INITIAL_FORM);
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);

  const [destinations, setDestinations] = useState([]);
  const [categories, setCategories] = useState([]);

  const [loading, setLoading] = useState(isEditMode);
  const [referenceLoading, setReferenceLoading] =
    useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [itineraryNotice] = useState(location.state?.itineraryError || '');
  const [itinerary, setItinerary] = useState([]);
  const [itineraryDirty, setItineraryDirty] = useState(false);
  const [itineraryCanEdit, setItineraryCanEdit] = useState(!isEditMode);
  const [itineraryEditReason, setItineraryEditReason] = useState('');
  const [tourServices, setTourServices] = useState([]);
  const [servicesDirty, setServicesDirty] = useState(false);
  const [servicesCanEdit, setServicesCanEdit] = useState(!isEditMode);
  const [servicesAvailable, setServicesAvailable] = useState(true);
  const [servicesEditReason, setServicesEditReason] = useState('');
  const [tourImages, setTourImages] = useState([]);
  const [imagesDirty, setImagesDirty] = useState(false);
  const [imagesCanEdit, setImagesCanEdit] = useState(!isEditMode);
  const [imagesEditReason, setImagesEditReason] = useState('');

  const pageTitle = useMemo(
    () =>
      isEditMode
        ? 'Chỉnh sửa tour'
        : 'Tạo tour mới',
    [isEditMode],
  );

  useEffect(() => {
    const loadReferenceData = async () => {
      try {
        setReferenceLoading(true);
        setError('');

        const [
          destinationsResponse,
          categoriesResponse,
        ] = await Promise.all([
          getDestinationsApi(),
          getCategoriesApi(),
        ]);

        setDestinations(
          Array.isArray(destinationsResponse)
            ? destinationsResponse
            : [],
        );

        setCategories(
          Array.isArray(categoriesResponse)
            ? categoriesResponse
            : [],
        );
      } catch (requestError) {
        console.error(requestError);

        setError(
          requestError?.response?.data?.message ||
            'Không thể tải danh sách điểm đến và danh mục.',
        );
      } finally {
        setReferenceLoading(false);
      }
    };

    loadReferenceData();
  }, []);

  useEffect(() => {
    if (!isEditMode) {
      return;
    }

    const loadTour = async () => {
      try {
        setLoading(true);
        setError('');

        const [tourResult, itineraryResult, servicesResult, imagesResult] = await Promise.allSettled([
          getMyTourApi(tourId),
          getMyTourItineraryApi(tourId),
          getMyTourServicesApi(tourId),
          getMyTourImagesApi(tourId),
        ]);
        if (tourResult.status === 'rejected') throw tourResult.reason;
        if (itineraryResult.status === 'rejected') throw itineraryResult.reason;

        const response = tourResult.value;
        const itineraryResponse = itineraryResult.value;
        const tour = response?.tour || response;

        if (!tour) {
          throw new Error('Tour không tồn tại.');
        }

        setOriginalTravelStyle(tour.travelStyle || '');
        setForm({
          destinationId:
            tour.destinationId?.toString() || '',
          categoryId:
            tour.categoryId?.toString() || '',
          title: tour.title || '',
          slug: tour.slug || '',
          description: tour.description || '',
          durationDays:
            tour.durationDays?.toString() || '1',
          travelStyle:
            tour.travelStyle || '',
          cancellationPolicy:
            tour.cancellationPolicy || '',
        });
        setSlugManuallyEdited(false);
        const days = itineraryResponse?.days || [];
        setItinerary(Array.isArray(days) ? days.map((day) => ({
          dayNumber: String(day.dayNumber),
          title: day.title || '',
          description: day.description || '',
        })) : []);
        setItineraryCanEdit(Boolean(itineraryResponse?.canEdit));
        setItineraryEditReason(itineraryResponse?.editReason || '');

        if (imagesResult.status === 'rejected') throw imagesResult.reason;
        const imagesResponse = imagesResult.value;
        setTourImages(Array.isArray(imagesResponse?.images)
          ? imagesResponse.images.map((image) => ({
              imageUrl: image.imageUrl || '',
              altText: image.altText || '',
              isPrimary: Boolean(image.isPrimary),
              sortOrder: String(image.sortOrder),
              failed: false,
            }))
          : []);
        setImagesCanEdit(Boolean(imagesResponse?.canEdit));
        setImagesEditReason(imagesResponse?.editReason || '');

        if (servicesResult.status === 'rejected') {
          setServicesAvailable(false);
          setServicesCanEdit(false);
          setServicesEditReason(
            servicesResult.reason?.response?.data?.message ||
              'Dịch vụ tour chưa được kích hoạt trên cơ sở dữ liệu.',
          );
        } else {
          const servicesResponse = servicesResult.value;
          setTourServices(Array.isArray(servicesResponse?.services)
            ? servicesResponse.services.map((service) => ({
                name: service.name || '',
                description: service.description || '',
                category: service.category || 'OTHER',
                isIncluded: Boolean(service.isIncluded),
                displayOrder: String(service.displayOrder),
              }))
            : []);
          setServicesCanEdit(Boolean(servicesResponse?.canEdit));
          setServicesEditReason(servicesResponse?.editReason || '');
        }
      } catch (requestError) {
        console.error(requestError);

        setError(
          requestError?.response?.data?.message ||
            'Không thể tải thông tin tour.',
        );
      } finally {
        setLoading(false);
      }
    };

    loadTour();
  }, [isEditMode, tourId]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const handleSectionNavigation = (event) => {
    const link = event.target.closest('a[href^="#"]');
    const target = link ? document.getElementById(link.hash.slice(1)) : null;
    if (!link || !target) return;

    event.preventDefault();
    const nav = link.closest('.company-tour-form-nav');
    const stickyTop = Number.parseFloat(window.getComputedStyle(nav).top) || 0;
    const offset = stickyTop + nav.getBoundingClientRect().height + 12;
    const top = Math.max(0, window.scrollY + target.getBoundingClientRect().top - offset);
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top, behavior: reduceMotion ? 'auto' : 'smooth' });
    window.history.replaceState(null, '', link.hash);
    target.focus({ preventScroll: true });
  };

  const handleTitleChange = (event) => {
    const title = event.target.value;

    setForm((current) => ({
      ...current,
      title,
      slug: slugManuallyEdited
        ? current.slug
        : createSlug(title),
    }));
  };

  const handleSlugChange = (event) => {
    setSlugManuallyEdited(true);
    setForm((current) => ({
      ...current,
      slug: createSlug(event.target.value),
    }));
  };

  const addItineraryDay = () => {
    const usedDays = new Set(itinerary.map((day) => Number(day.dayNumber)));
    const duration = Number(form.durationDays);
    let nextDay = 1;
    while (usedDays.has(nextDay) && nextDay <= duration) nextDay += 1;
    if (nextDay > duration) {
      setError(`Tour ${duration} ngày không thể thêm ngày lịch trình mới.`);
      return;
    }
    setItinerary((current) => [...current, {
      dayNumber: String(nextDay),
      title: '',
      description: '',
    }]);
    setItineraryDirty(true);
  };

  const updateItineraryDay = (index, field, value) => {
    setItinerary((current) => current.map((day, dayIndex) =>
      dayIndex === index ? { ...day, [field]: value } : day,
    ));
    setItineraryDirty(true);
  };

  const removeItineraryDay = (index) => {
    setItinerary((current) => current.filter((_, dayIndex) => dayIndex !== index));
    setItineraryDirty(true);
  };

  const getItineraryPayload = () => {
    const days = itinerary.map((day) => ({
      dayNumber: Number(day.dayNumber),
      title: day.title.trim(),
      description: day.description.trim(),
    }));
    const duration = Number(form.durationDays);
    const dayNumbers = days.map((day) => day.dayNumber);

    if (days.some((day) => !Number.isInteger(day.dayNumber) || day.dayNumber < 1 || day.dayNumber > duration)) {
      throw new Error(`Ngày lịch trình phải nằm trong thời lượng 1-${duration} ngày.`);
    }
    if (new Set(dayNumbers).size !== dayNumbers.length) {
      throw new Error('Mỗi ngày trong lịch trình chỉ được xuất hiện một lần.');
    }
    if (days.some((day) => !day.title || !day.description)) {
      throw new Error('Mỗi ngày phải có tiêu đề và mô tả hoạt động.');
    }
    return days.sort((first, second) => first.dayNumber - second.dayNumber);
  };

  const addTourService = () => {
    const nextOrder = tourServices.reduce(
      (highest, service) => Math.max(highest, Number(service.displayOrder) || 0),
      0,
    ) + 1;
    setTourServices((current) => [...current, {
      name: '',
      description: '',
      category: 'OTHER',
      isIncluded: true,
      displayOrder: String(nextOrder),
    }]);
    setServicesDirty(true);
  };

  const updateTourService = (index, field, value) => {
    setTourServices((current) => current.map((service, serviceIndex) =>
      serviceIndex === index ? { ...service, [field]: value } : service,
    ));
    setServicesDirty(true);
  };

  const removeTourService = (index) => {
    setTourServices((current) => current.filter((_, serviceIndex) => serviceIndex !== index));
    setServicesDirty(true);
  };

  const getServicesPayload = () => {
    const services = tourServices.map((service) => ({
      name: service.name.trim(),
      description: service.description.trim() || undefined,
      category: service.category,
      isIncluded: Boolean(service.isIncluded),
      displayOrder: Number(service.displayOrder),
    }));
    const orders = services.map((service) => service.displayOrder);

    if (services.some((service) => !service.name)) {
      throw new Error('Mỗi dịch vụ phải có tên.');
    }
    if (services.some((service) => !Number.isInteger(service.displayOrder) || service.displayOrder < 1)) {
      throw new Error('Thứ tự dịch vụ phải là số nguyên lớn hơn 0.');
    }
    if (new Set(orders).size !== orders.length) {
      throw new Error('Thứ tự hiển thị của mỗi dịch vụ phải là duy nhất.');
    }
    return services.sort((first, second) => first.displayOrder - second.displayOrder);
  };

  const addTourImage = () => {
    if (tourImages.length >= 12) {
      setError('Mỗi tour được quản lý tối đa 12 hình ảnh.');
      return;
    }
    setTourImages((current) => [...current, {
      imageUrl: '',
      altText: '',
      isPrimary: current.length === 0,
      sortOrder: String(current.length),
      failed: false,
    }]);
    setImagesDirty(true);
  };

  const updateTourImage = (index, field, value) => {
    setTourImages((current) => current.map((image, imageIndex) =>
      imageIndex === index
        ? { ...image, [field]: value, failed: field === 'failed' ? value : false }
        : image,
    ));
    setImagesDirty(true);
  };

  const setPrimaryImage = (index) => {
    setTourImages((current) => current.map((image, imageIndex) => ({
      ...image,
      isPrimary: imageIndex === index,
    })));
    setImagesDirty(true);
  };

  const removeTourImage = (index) => {
    setTourImages((current) => {
      const next = current.filter((_, imageIndex) => imageIndex !== index)
        .map((image, imageIndex) => ({ ...image, sortOrder: String(imageIndex) }));
      if (next.length > 0 && !next.some((image) => image.isPrimary)) {
        next[0] = { ...next[0], isPrimary: true };
      }
      return next;
    });
    setImagesDirty(true);
  };

  const moveTourImage = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= tourImages.length) return;
    setTourImages((current) => {
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next.map((image, imageIndex) => ({
        ...image,
        sortOrder: String(imageIndex),
      }));
    });
    setImagesDirty(true);
  };

  const getImagesPayload = () => {
    const images = tourImages.map((image, index) => ({
      imageUrl: image.imageUrl.trim(),
      altText: image.altText.trim() || undefined,
      isPrimary: Boolean(image.isPrimary),
      sortOrder: index,
    }));
    const urls = images.map((image) => image.imageUrl.toLowerCase());
    if (images.some((image) => !/^https?:\/\/\S+$/i.test(image.imageUrl))) {
      throw new Error('URL hình ảnh phải bắt đầu bằng http:// hoặc https:// và không được để trống.');
    }
    if (new Set(urls).size !== urls.length) {
      throw new Error('Mỗi URL hình ảnh chỉ được xuất hiện một lần trong tour.');
    }
    if (images.length > 0 && images.filter((image) => image.isPrimary).length !== 1) {
      throw new Error('Vui lòng chọn đúng một ảnh chính cho tour.');
    }
    return images;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError('');

      const payload = {
        destinationId: Number(form.destinationId),
        categoryId: Number(form.categoryId),
        title: form.title.trim(),
        slug: form.slug.trim(),
        description:
          form.description.trim() || null,
        durationDays: Number(form.durationDays),
        travelStyle: form.travelStyle,
        cancellationPolicy:
          form.cancellationPolicy.trim() || null,
      };

      if (
        !payload.destinationId ||
        !payload.categoryId
      ) {
        setError(
          'Vui lòng chọn điểm đến và danh mục.',
        );
        return;
      }

      if (!payload.title || !payload.slug) {
        setError(
          'Vui lòng nhập đầy đủ tên tour và slug.',
        );
        return;
      }

      if (
        !Number.isInteger(payload.durationDays) ||
        payload.durationDays < 1
      ) {
        setError(
          'Thời lượng tour phải là số nguyên lớn hơn hoặc bằng 1.',
        );
        return;
      }

      let itineraryPayload = [];
      let servicesPayload = [];
      let imagesPayload = [];
      try {
        itineraryPayload = getItineraryPayload();
        servicesPayload = getServicesPayload();
        imagesPayload = getImagesPayload();
      } catch (validationError) {
        setError(validationError.message);
        return;
      }

      let savedTour;
      if (isEditMode) {
        savedTour = await updateMyTourApi(tourId, payload);
      } else {
        savedTour = await createTourApi(payload);
      }

      const savedTourId = Number(savedTour?.tour?.id || savedTour?.id || tourId);
      const shouldSaveItinerary = itineraryCanEdit &&
        (itineraryDirty || (!isEditMode && itineraryPayload.length > 0));

      if (shouldSaveItinerary) {
        try {
          await replaceMyTourItineraryApi(savedTourId, itineraryPayload);
        } catch (itineraryRequestError) {
          const itineraryMessage = itineraryRequestError?.response?.data?.message ||
            'Tour đã được lưu nhưng lịch trình chưa lưu thành công.';
          if (!isEditMode && savedTourId) {
            navigate(`/company/tours/${savedTourId}/edit`, {
              replace: true,
              state: { itineraryError: itineraryMessage },
            });
            return;
          }
          throw itineraryRequestError;
        }
      }

      const shouldSaveServices = servicesAvailable && servicesCanEdit &&
        (servicesDirty || (!isEditMode && servicesPayload.length > 0));
      if (shouldSaveServices) {
        try {
          await replaceMyTourServicesApi(savedTourId, servicesPayload);
        } catch (servicesRequestError) {
          const servicesMessage = servicesRequestError?.response?.data?.message ||
            'Tour đã được lưu nhưng danh sách dịch vụ chưa lưu thành công.';
          if (!isEditMode && savedTourId) {
            navigate(`/company/tours/${savedTourId}/edit`, {
              replace: true,
              state: { itineraryError: servicesMessage },
            });
            return;
          }
          throw servicesRequestError;
        }
      }

      const shouldSaveImages = imagesCanEdit &&
        (imagesDirty || (!isEditMode && imagesPayload.length > 0));
      if (shouldSaveImages) {
        try {
          await replaceMyTourImagesApi(savedTourId, imagesPayload);
        } catch (imagesRequestError) {
          const imagesMessage = imagesRequestError?.response?.data?.message ||
            'Tour đã được lưu nhưng danh sách hình ảnh chưa lưu thành công.';
          if (!isEditMode && savedTourId) {
            navigate(`/company/tours/${savedTourId}/edit`, {
              replace: true,
              state: { itineraryError: imagesMessage },
            });
            return;
          }
          throw imagesRequestError;
        }
      }

      navigate('/company/tours');
    } catch (requestError) {
      console.error(requestError);

      const message =
        requestError?.response?.data?.message;

      setError(
        Array.isArray(message)
          ? message.join(', ')
          : message ||
              'Không thể lưu tour. Vui lòng kiểm tra lại dữ liệu.',
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading || referenceLoading) {
    return (
      <PageContainer>
        <section className="section company-page-section">
          <div className="company-tour-form-loading">
            <FileText size={28} />
            <strong>
              {loading
                ? 'Đang tải thông tin tour...'
                : 'Đang tải dữ liệu tour...'}
            </strong>
          </div>
        </section>
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <section className="section company-page-section">
        <div className="company-page-header">
          <div>
            <span className="section-eyebrow">
              TOUR MANAGEMENT
            </span>

            <h1>{pageTitle}</h1>

            <p>
              {isEditMode
                ? 'Cập nhật thông tin tour của company.'
                : 'Tạo một tour mới cho company.'}
            </p>
          </div>

          <Link
            to="/company/tours"
            className="company-secondary-button"
          >
            <ArrowLeft size={17} />
            Quay lại
          </Link>
        </div>

        {error && (
          <div className="company-page-alert error">
            {error}
          </div>
        )}

        {itineraryNotice && (
          <div className="company-page-alert error">
            {itineraryNotice}
          </div>
        )}

        <form
          className="company-tour-form"
          onSubmit={handleSubmit}
        >
          <nav className="company-tour-form-nav" aria-label="Các phần của biểu mẫu tour" onClick={handleSectionNavigation}>
            <a href="#tour-basic-information">Thông tin chung</a>
            <a href="#tour-images">Hình ảnh</a>
            <a href="#tour-itinerary">Lịch trình</a>
            <a href="#tour-services">Dịch vụ</a>
          </nav>

          <div id="tour-basic-information" className="company-tour-form-card" tabIndex="-1">
            <div className="company-tour-form-card-header">
              <div className="company-tour-form-card-icon">
                <Map size={20} />
              </div>

              <div>
                <h2>Thông tin cơ bản</h2>
                <p>
                  Thông tin chính của tour du lịch.
                </p>
              </div>
            </div>

            <div className="company-tour-form-grid">
              <div className="company-form-field full">
                <label htmlFor="title">
                  Tên tour
                </label>

                <input
                  id="title"
                  name="title"
                  type="text"
                  value={form.title}
                  onChange={handleTitleChange}
                  placeholder="Ví dụ: Khám phá Hội An 3 ngày 2 đêm"
                  minLength={2}
                  required
                />
              </div>

              <div className="company-form-field">
                <label htmlFor="slug">
                  Slug
                </label>

                <input
                  id="slug"
                  name="slug"
                  type="text"
                  value={form.slug}
                  onChange={handleSlugChange}
                  placeholder="kham-pha-hoi-an-3-ngay-2-dem"
                  minLength={2}
                  required
                />

                <small>
                  Chỉ dùng chữ thường, số và dấu gạch ngang.
                </small>
              </div>

              <div className="company-form-field">
                <label htmlFor="durationDays">
                  Thời lượng
                </label>

                <div className="company-input-with-suffix">
                  <input
                    id="durationDays"
                    name="durationDays"
                    type="number"
                    min="1"
                    step="1"
                    value={form.durationDays}
                    onChange={handleChange}
                    required
                  />

                  <span>ngày</span>
                </div>
              </div>

              <div className="company-form-field">
                <label htmlFor="destinationId">
                  Điểm đến
                </label>

                <select
                  id="destinationId"
                  name="destinationId"
                  value={form.destinationId}
                  onChange={handleChange}
                  required
                >
                  <option value="">
                    -- Chọn điểm đến --
                  </option>

                  {destinations.map((destination) => (
                    <option
                      key={destination.id}
                      value={destination.id}
                    >
                      {destination.name}
                    </option>
                  ))}
                </select>

                <small>
                  Chỉ hiển thị điểm đến đang hoạt động.
                </small>
              </div>

              <div className="company-form-field">
                <label htmlFor="categoryId">
                  Danh mục
                </label>

                <select
                  id="categoryId"
                  name="categoryId"
                  value={form.categoryId}
                  onChange={handleChange}
                  required
                >
                  <option value="">
                    -- Chọn danh mục --
                  </option>

                  {categories.map((category) => (
                    <option
                      key={category.id}
                      value={category.id}
                    >
                      {category.name}
                    </option>
                  ))}
                </select>

                <small>
                  Chỉ hiển thị danh mục đang hoạt động.
                </small>
              </div>

              <div className="company-form-field">
                <label htmlFor="travelStyle">
                  Phong cách du lịch
                </label>

                <select
                  id="travelStyle"
                  name="travelStyle"
                  value={form.travelStyle}
                  onChange={handleChange}
                  required
                  disabled={stylesLoading || Boolean(stylesError)}
                >
                  <option value="">Chọn phong cách</option>
                  {travelStyles.filter((style) => style.isActive || (isEditMode && style.code === originalTravelStyle)).map((style) => (
                    <option
                      key={style.code}
                      value={style.code}
                    >
                      {style.name}{style.isActive ? '' : ' (ngừng hoạt động, hiện tại)'}
                    </option>
                  ))}
                </select>
                {stylesError && <small role="alert">{stylesError}</small>}
              </div>

              <div className="company-form-field full">
                <label htmlFor="description">
                  Mô tả tour
                </label>

                <textarea
                  id="description"
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  rows="6"
                  placeholder="Mô tả lịch trình, điểm nổi bật và trải nghiệm của tour..."
                />
              </div>

              <div className="company-form-field full">
                <label htmlFor="cancellationPolicy">
                  Chính sách hủy
                </label>

                <textarea
                  id="cancellationPolicy"
                  name="cancellationPolicy"
                  value={form.cancellationPolicy}
                  onChange={handleChange}
                  rows="4"
                  placeholder="Nhập chính sách hủy tour..."
                />
              </div>
            </div>
          </div>

          <div id="tour-images" className="company-tour-form-card company-images-editor" tabIndex="-1">
            <div className="company-tour-form-card-header">
              <div className="company-tour-form-card-icon"><ImageIcon size={20} /></div>
              <div>
                <h2>Hình ảnh tour</h2>
                <p>Ảnh chính được dùng nhất quán tại Trang chủ, Khám phá và trang chi tiết tour.</p>
              </div>
            </div>

            {!imagesCanEdit && (
              <div className="company-itinerary-lock" role="status">
                {imagesEditReason || 'Hình ảnh tour hiện chỉ được phép xem.'}
              </div>
            )}

            {tourImages.length === 0 ? (
              <div className="company-itinerary-empty">
                <ImageIcon size={26} />
                <strong>Chưa có hình ảnh tour</strong>
                <span>Thêm URL ảnh HTTP/HTTPS hợp lệ; hệ thống không tự tải hoặc sao chép ảnh.</span>
              </div>
            ) : (
              <div className="company-image-items">
                {tourImages.map((image, index) => (
                  <article className="company-image-item" key={`${image.imageUrl}-${index}`}>
                    <div className="company-image-preview">
                      {image.imageUrl && !image.failed ? (
                        <img
                          src={image.imageUrl}
                          alt={image.altText || `Ảnh tour ${index + 1}`}
                          loading="lazy"
                          onError={() => updateTourImage(index, 'failed', true)}
                        />
                      ) : <ImageIcon size={28} />}
                    </div>
                    <div className="company-image-fields">
                      <label>
                        <span>URL hình ảnh</span>
                        <input
                          type="url"
                          value={image.imageUrl}
                          maxLength="2048"
                          required
                          disabled={!imagesCanEdit}
                          placeholder="https://example.com/tour-image.jpg"
                          onChange={(event) => updateTourImage(index, 'imageUrl', event.target.value)}
                        />
                      </label>
                      <label>
                        <span>Mô tả ảnh</span>
                        <input
                          value={image.altText}
                          maxLength="255"
                          disabled={!imagesCanEdit}
                          placeholder="Ví dụ: Hồ Xuân Hương vào buổi sáng"
                          onChange={(event) => updateTourImage(index, 'altText', event.target.value)}
                        />
                      </label>
                    </div>
                    <div className="company-image-actions">
                      <label className="company-image-primary">
                        <input
                          type="radio"
                          name="primary-tour-image"
                          checked={image.isPrimary}
                          disabled={!imagesCanEdit}
                          onChange={() => setPrimaryImage(index)}
                        />
                        Ảnh chính
                      </label>
                      {imagesCanEdit && (
                        <>
                          <button type="button" onClick={() => moveTourImage(index, -1)} disabled={index === 0} title="Đưa ảnh lên" aria-label="Đưa ảnh lên"><ArrowUp size={17} /></button>
                          <button type="button" onClick={() => moveTourImage(index, 1)} disabled={index === tourImages.length - 1} title="Đưa ảnh xuống" aria-label="Đưa ảnh xuống"><ArrowDown size={17} /></button>
                          <button type="button" onClick={() => removeTourImage(index)} title="Xóa ảnh" aria-label={`Xóa ảnh ${index + 1}`}><Trash2 size={17} /></button>
                        </>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}

            {imagesCanEdit && (
              <button type="button" className="company-itinerary-add" onClick={addTourImage} disabled={tourImages.length >= 12}>
                <Plus size={17} />Thêm hình ảnh
              </button>
            )}
          </div>

          <div id="tour-itinerary" className="company-tour-form-card company-itinerary-editor" tabIndex="-1">
            <div className="company-tour-form-card-header">
              <div className="company-tour-form-card-icon"><Route size={20} /></div>
              <div>
                <h2>Lịch trình theo ngày</h2>
                <p>Nội dung công khai khách hàng sẽ thấy trên trang chi tiết tour.</p>
              </div>
            </div>

            {!itineraryCanEdit && (
              <div className="company-itinerary-lock" role="status">
                {itineraryEditReason || 'Lịch trình hiện chỉ được phép xem.'}
              </div>
            )}

            {itinerary.length === 0 ? (
              <div className="company-itinerary-empty">
                <Route size={26} />
                <strong>Chưa có lịch trình</strong>
                <span>Thêm từng ngày theo thời lượng thực tế của tour.</span>
              </div>
            ) : (
              <div className="company-itinerary-days">
                {itinerary.map((day, index) => (
                  <article className="company-itinerary-day" key={`${day.dayNumber}-${index}`}>
                    <div className="company-itinerary-day-number">
                      <label htmlFor={`itinerary-day-${index}`}>Ngày</label>
                      <input
                        id={`itinerary-day-${index}`}
                        type="number"
                        min="1"
                        max={form.durationDays}
                        value={day.dayNumber}
                        disabled={!itineraryCanEdit}
                        onChange={(event) => updateItineraryDay(index, 'dayNumber', event.target.value)}
                      />
                    </div>
                    <div className="company-itinerary-day-content">
                      <label htmlFor={`itinerary-title-${index}`}>Tiêu đề</label>
                      <input
                        id={`itinerary-title-${index}`}
                        value={day.title}
                        maxLength="255"
                        required
                        disabled={!itineraryCanEdit}
                        placeholder="Ví dụ: Khám phá phố cổ"
                        onChange={(event) => updateItineraryDay(index, 'title', event.target.value)}
                      />
                      <label htmlFor={`itinerary-description-${index}`}>Mô tả hoạt động</label>
                      <textarea
                        id={`itinerary-description-${index}`}
                        value={day.description}
                        rows="4"
                        required
                        disabled={!itineraryCanEdit}
                        placeholder="Mô tả các hoạt động trong ngày..."
                        onChange={(event) => updateItineraryDay(index, 'description', event.target.value)}
                      />
                    </div>
                    {itineraryCanEdit && (
                      <button
                        type="button"
                        className="company-itinerary-remove"
                        onClick={() => removeItineraryDay(index)}
                        aria-label={`Xóa ngày ${day.dayNumber}`}
                        title="Xóa ngày"
                      >
                        <Trash2 size={18} />
                      </button>
                    )}
                  </article>
                ))}
              </div>
            )}

            {itineraryCanEdit && (
              <button type="button" className="company-itinerary-add" onClick={addItineraryDay}>
                <Plus size={17} />Thêm ngày
              </button>
            )}
          </div>

          <div id="tour-services" className="company-tour-form-card company-services-editor" tabIndex="-1">
            <div className="company-tour-form-card-header">
              <div className="company-tour-form-card-icon"><PackageCheck size={20} /></div>
              <div>
                <h2>Dịch vụ tour</h2>
                <p>Phân biệt rõ dịch vụ đã gồm trong giá và chi phí khách tự thanh toán.</p>
              </div>
            </div>

            {(!servicesAvailable || !servicesCanEdit) && (
              <div className="company-itinerary-lock" role="status">
                {servicesEditReason || 'Danh sách dịch vụ hiện chỉ được phép xem.'}
              </div>
            )}

            {tourServices.length === 0 ? (
              <div className="company-itinerary-empty">
                <PackageCheck size={26} />
                <strong>Chưa có dịch vụ tour</strong>
                <span>Không có nội dung dịch vụ giả được hiển thị cho khách hàng.</span>
              </div>
            ) : (
              <div className="company-service-items">
                {tourServices.map((service, index) => (
                  <article className="company-service-item" key={`${service.displayOrder}-${index}`}>
                    <div className="company-service-item-grid">
                      <label>
                        <span>Tên dịch vụ</span>
                        <input
                          value={service.name}
                          maxLength="255"
                          required
                          disabled={!servicesCanEdit}
                          placeholder="Ví dụ: Xe đưa đón hai chiều"
                          onChange={(event) => updateTourService(index, 'name', event.target.value)}
                        />
                      </label>
                      <label>
                        <span>Loại dịch vụ</span>
                        <select
                          value={service.category}
                          disabled={!servicesCanEdit}
                          onChange={(event) => updateTourService(index, 'category', event.target.value)}
                        >
                          {SERVICE_CATEGORIES.map((category) => (
                            <option key={category.value} value={category.value}>{category.label}</option>
                          ))}
                        </select>
                      </label>
                      <label>
                        <span>Phạm vi chi phí</span>
                        <select
                          value={service.isIncluded ? 'included' : 'excluded'}
                          disabled={!servicesCanEdit}
                          onChange={(event) => updateTourService(index, 'isIncluded', event.target.value === 'included')}
                        >
                          <option value="included">Đã bao gồm</option>
                          <option value="excluded">Không bao gồm</option>
                        </select>
                      </label>
                      <label>
                        <span>Thứ tự</span>
                        <input
                          type="number"
                          min="1"
                          step="1"
                          value={service.displayOrder}
                          disabled={!servicesCanEdit}
                          onChange={(event) => updateTourService(index, 'displayOrder', event.target.value)}
                        />
                      </label>
                      <label className="full">
                        <span>Mô tả</span>
                        <textarea
                          rows="3"
                          value={service.description}
                          maxLength="5000"
                          disabled={!servicesCanEdit}
                          placeholder="Thông tin thêm về dịch vụ (không bắt buộc)..."
                          onChange={(event) => updateTourService(index, 'description', event.target.value)}
                        />
                      </label>
                    </div>
                    {servicesCanEdit && (
                      <button
                        type="button"
                        className="company-itinerary-remove"
                        onClick={() => removeTourService(index)}
                        aria-label={`Xóa dịch vụ ${service.name || index + 1}`}
                        title="Xóa dịch vụ"
                      >
                        <Trash2 size={18} />
                      </button>
                    )}
                  </article>
                ))}
              </div>
            )}

            {servicesAvailable && servicesCanEdit && (
              <button type="button" className="company-itinerary-add" onClick={addTourService}>
                <Plus size={17} />Thêm dịch vụ
              </button>
            )}
          </div>

          <div className="company-tour-form-footer">
            <Link
              to="/company/tours"
              className="company-secondary-button"
            >
              Hủy
            </Link>

            <button
              type="submit"
              className="company-primary-button"
              disabled={saving}
            >
              <Save size={17} />

              {saving
                ? 'Đang lưu...'
                : isEditMode
                  ? 'Lưu thay đổi'
                  : 'Tạo tour'}
            </button>
          </div>
        </form>
      </section>
    </PageContainer>
  );
}
