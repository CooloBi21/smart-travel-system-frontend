import { useCallback, useEffect, useMemo, useState } from 'react';
import { Compass, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';

import { getPublicToursApi } from '../../api/tours.api';
import { recordBehaviorApi } from '../../api/behavior.api';
import { useAuth } from '../../context/useAuth';
import TourCard from '../../components/tours/TourCard';
import PageContainer from '../../components/layout/PageContainer';
import useTravelStyles from '../../hooks/useTravelStyles';
import './customer-pages.css';

const EMPTY_FILTERS = {
  company: '',
  destination: '',
  category: '',
  travelStyle: '',
  duration: '',
  minPrice: '',
  maxPrice: '',
};

const CATEGORY_LABELS = {
  DAY_TOUR: 'Tour trong ngày',
  PACKAGE_TOUR: 'Tour trọn gói',
  CUSTOM_TOUR: 'Tour thiết kế riêng',
};

const getFilterOptionLabel = (field, value, styleLabel) => {
  if (field === 'category') return CATEGORY_LABELS[value] || value;
  if (field === 'travelStyle') return styleLabel(value);
  return value;
};

const normalizeTours = (response) => {
  const data = response?.data || response?.tours || response || [];
  return Array.isArray(data) ? data : [];
};

export default function ExplorePage() {
  const { user, isAuthenticated } = useAuth();
  const { label: styleLabel } = useTravelStyles();
  const [searchParams, setSearchParams] = useSearchParams();
  const [tours, setTours] = useState([]);
  const keyword = searchParams.get('q') || '';
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isAuthenticated || user?.roleCode !== 'CUSTOMER' || !keyword.trim()) return undefined;
    const timer = setTimeout(() => { recordBehaviorApi('SEARCH').catch(() => {}); }, 800);
    return () => clearTimeout(timer);
  }, [isAuthenticated, user?.id, user?.roleCode, keyword]);

  const loadTours = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      setTours(normalizeTours(await getPublicToursApi()));
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Không thể tải danh sách tour lúc này.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    getPublicToursApi()
      .then((response) => {
        if (!cancelled) setTours(normalizeTours(response));
      })
      .catch((requestError) => {
        if (!cancelled) {
          setError(requestError.response?.data?.message || 'Không thể tải danh sách tour lúc này.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const setKeyword = (value) => {
    const next = new URLSearchParams(searchParams);
    const normalized = value.trimStart();
    if (normalized) next.set('q', normalized);
    else next.delete('q');
    setSearchParams(next, { replace: true });
  };

  const options = useMemo(() => {
    const unique = (field) => [...new Set(
      tours.map((tour) => tour[field]).filter((value) => String(value || '').trim()),
    )].sort((a, b) => String(a).localeCompare(String(b), 'vi'));

    return {
      companies: unique('companyName'),
      destinations: unique('destinationName'),
      categories: unique('categoryCode'),
      travelStyles: unique('travelStyle'),
    };
  }, [tours]);

  const filteredTours = useMemo(() => {
    const query = keyword.trim().toLocaleLowerCase('vi');
    const priceActive = filters.minPrice !== '' || filters.maxPrice !== '';
    const min = filters.minPrice === '' ? null : Number(filters.minPrice);
    const max = filters.maxPrice === '' ? null : Number(filters.maxPrice);
    const invalidPrice = (min !== null && (!Number.isFinite(min) || min < 0)) ||
      (max !== null && (!Number.isFinite(max) || max < 0)) ||
      (min !== null && max !== null && min > max);

    return tours.filter((tour) => {
      const searchable = [
        tour.title,
        tour.description,
        tour.destinationName,
        tour.categoryCode,
        tour.companyName,
        tour.travelStyle,
      ].filter(Boolean).join(' ').toLocaleLowerCase('vi');
      const duration = Number(tour.durationDays);
      const durationMatches = !filters.duration ||
        (filters.duration === 'short' && duration <= 3) ||
        (filters.duration === 'medium' && duration >= 4 && duration <= 6) ||
        (filters.duration === 'long' && duration >= 7);
      const price = tour.minPrice == null || tour.minPrice === '' ? null : Number(tour.minPrice);
      const priceMatches = !priceActive || (!invalidPrice && price !== null && Number.isFinite(price) &&
        (min === null || price >= min) && (max === null || price <= max));

      return (!query || searchable.includes(query)) &&
        (!filters.company || tour.companyName === filters.company) &&
        (!filters.destination || tour.destinationName === filters.destination) &&
        (!filters.category || tour.categoryCode === filters.category) &&
        (!filters.travelStyle || tour.travelStyle === filters.travelStyle) &&
        durationMatches && priceMatches;
    });
  }, [filters, keyword, tours]);

  const activeFilterCount = Object.values(filters).filter(Boolean).length;
  const updateFilter = (field, value) => {
    setFilters((current) => ({ ...current, [field]: value }));
  };
  const clearAll = () => {
    setFilters(EMPTY_FILTERS);
    setKeyword('');
  };

  const filterControls = (
    <>
      <div className="explore-filter-title">
        <div><SlidersHorizontal size={18} /><strong>Bộ lọc</strong></div>
        <button type="button" onClick={() => setFiltersOpen(false)} aria-label="Đóng bộ lọc"><X size={19} /></button>
      </div>
      {[
        ['company', 'Doanh nghiệp', options.companies],
        ['destination', 'Điểm đến', options.destinations],
        ['category', 'Loại tour', options.categories],
        ['travelStyle', 'Phong cách', options.travelStyles],
      ].map(([field, label, values]) => values.length > 0 && (
        <label className="explore-filter-field" key={field}>
          <span>{label}</span>
          <select value={filters[field]} onChange={(event) => updateFilter(field, event.target.value)}>
            <option value="">Tất cả</option>
            {values.map((value) => (
              <option key={value} value={value}>
                {getFilterOptionLabel(field, value, styleLabel)}
              </option>
            ))}
          </select>
        </label>
      ))}
      <label className="explore-filter-field">
        <span>Thời lượng</span>
        <select value={filters.duration} onChange={(event) => updateFilter('duration', event.target.value)}>
          <option value="">Tất cả</option>
          <option value="short">Tối đa 3 ngày</option>
          <option value="medium">4 - 6 ngày</option>
          <option value="long">Từ 7 ngày</option>
        </select>
      </label>
      <label className="explore-filter-field">
        <span>Giá khởi điểm tối thiểu (đ)</span>
        <input type="number" min="0" step="1" value={filters.minPrice} onChange={(event) => updateFilter('minPrice', event.target.value)} />
      </label>
      <label className="explore-filter-field">
        <span>Giá khởi điểm tối đa (đ)</span>
        <input type="number" min="0" step="1" value={filters.maxPrice} onChange={(event) => updateFilter('maxPrice', event.target.value)} />
      </label>
      {((filters.minPrice !== '' && Number(filters.minPrice) < 0) ||
        (filters.maxPrice !== '' && Number(filters.maxPrice) < 0) ||
        (filters.minPrice !== '' && filters.maxPrice !== '' && Number(filters.minPrice) > Number(filters.maxPrice))) &&
        <p role="alert">Khoảng giá không hợp lệ. Giá tối đa phải lớn hơn hoặc bằng giá tối thiểu.</p>}
      <button className="explore-reset" type="button" onClick={clearAll} disabled={!keyword && !activeFilterCount}>
        <RotateCcw size={15} /> Xóa bộ lọc
      </button>
    </>
  );

  return (
    <PageContainer className="explore-page">
      <header className="explore-heading">
        <span className="section-eyebrow">KHÁM PHÁ STS</span>
        <h1>Tìm hành trình dành cho bạn</h1>
        <p>Khám phá tour từ các doanh nghiệp đang hoạt động trên nền tảng.</p>
      </header>

      <section className="explore-toolbar" aria-label="Tìm kiếm tour">
        <div className="explore-search">
          <Search size={20} />
          <label className="sr-only" htmlFor="explore-search">Tìm kiếm tour</label>
          <input id="explore-search" value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="Tìm theo tour, điểm đến hoặc doanh nghiệp..." />
          {keyword && <button type="button" onClick={() => setKeyword('')} aria-label="Xóa từ khóa"><X size={18} /></button>}
        </div>
        <button type="button" className="explore-filter-toggle" onClick={() => setFiltersOpen(true)} aria-expanded={filtersOpen}>
          <SlidersHorizontal size={18} /> Bộ lọc
          {activeFilterCount > 0 && <span>{activeFilterCount}</span>}
        </button>
      </section>

      <div className="explore-layout">
        <aside className={`explore-filters ${filtersOpen ? 'is-open' : ''}`} aria-label="Bộ lọc tour">{filterControls}</aside>
        {filtersOpen && <button className="explore-filter-backdrop" type="button" aria-label="Đóng bộ lọc" onClick={() => setFiltersOpen(false)} />}

        <section className="explore-results" aria-live="polite">
          {!loading && !error && (
            <div className="explore-results-heading">
              <div>
                <h2>{keyword ? `Kết quả cho “${keyword}”` : 'Tất cả tour'}</h2>
                <span>{filteredTours.length} hành trình phù hợp</span>
              </div>
            </div>
          )}

          {loading && (
            <div className="explore-card-list" aria-label="Đang tải tour">
              {[0, 1, 2].map((item) => <div className="explore-tour-skeleton" key={item} aria-hidden="true"><span /><div><i /><i /><i /></div></div>)}
            </div>
          )}

          {!loading && error && (
            <div className="customer-state customer-state-error" role="alert">
              <strong>Chưa thể tải danh sách tour</strong>
              <p>{error}</p>
              <button type="button" onClick={loadTours}>Thử lại</button>
            </div>
          )}

          {!loading && !error && filteredTours.length === 0 && (
            <div className="customer-state">
              <Compass size={32} />
              <strong>Không tìm thấy tour phù hợp</strong>
              <p>Hãy thử từ khóa khác hoặc xóa bớt bộ lọc.</p>
              <button type="button" onClick={clearAll}>Xóa bộ lọc</button>
            </div>
          )}

          {!loading && !error && filteredTours.length > 0 && (
            <div className="explore-card-list">
              {filteredTours.map((tour) => <TourCard key={tour.id} tour={tour} variant="horizontal" />)}
            </div>
          )}
        </section>
      </div>
    </PageContainer>
  );
}
