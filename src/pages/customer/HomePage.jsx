import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, Compass, MapPin, Search, Sparkles } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

import { getPublicToursApi } from '../../api/tours.api';
import TourCard from '../../components/tours/TourCard';

import './customer-pages.css';

const QUICK_SEARCHES = [
  { label: 'Biển', value: 'BEACH' },
  { label: 'Văn hóa', value: 'CULTURE' },
  { label: 'Khám phá', value: 'EXPLORE' },
  { label: 'Nghỉ dưỡng', value: 'RELAX' },
  { label: 'Phiêu lưu', value: 'ADVENTURE' },
];

const getTours = (response) => {
  const data = response?.data || response?.tours || response || [];
  return Array.isArray(data) ? data : [];
};

export default function HomePage() {
  const navigate = useNavigate();
  const [keyword, setKeyword] = useState('');
  const [tours, setTours] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadTours = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      setTours(getTours(await getPublicToursApi()).slice(0, 4));
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          'Không thể tải danh sách tour lúc này.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    const loadInitialTours = async () => {
      try {
        const response = await getPublicToursApi();
        if (!cancelled) setTours(getTours(response).slice(0, 4));
      } catch (requestError) {
        if (!cancelled) {
          setError(
            requestError.response?.data?.message ||
              'Không thể tải danh sách tour lúc này.',
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadInitialTours();
    return () => { cancelled = true; };
  }, []);

  const goToExplore = (query = keyword) => {
    const normalized = query.trim();
    navigate(normalized ? `/explore?q=${encodeURIComponent(normalized)}` : '/explore');
  };

  return (
    <main className="customer-home">
      <section className="home-hero">
        <div className="home-hero-inner">
          <div className="home-hero-copy">
            <span className="home-hero-eyebrow">
              <Sparkles size={16} />
              Nền tảng du lịch đa doanh nghiệp
            </span>
            <h1>Khám phá chuyến đi<span>phù hợp với bạn</span></h1>
            <p>
              Tìm và đặt tour từ các doanh nghiệp du lịch trên cùng một nền
              tảng, với thông tin lịch khởi hành rõ ràng và gợi ý cá nhân hóa.
            </p>

            <form
              className="home-search"
              onSubmit={(event) => {
                event.preventDefault();
                goToExplore();
              }}
            >
              <Search size={21} aria-hidden="true" />
              <label className="sr-only" htmlFor="home-tour-search">Tìm tour hoặc điểm đến</label>
              <input
                id="home-tour-search"
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
                placeholder="Bạn muốn đi đâu?"
              />
              <button type="submit">Tìm tour<ArrowRight size={17} /></button>
            </form>

            <div className="home-quick-searches" aria-label="Gợi ý tìm kiếm">
              <span>Gợi ý:</span>
              {QUICK_SEARCHES.map((item) => (
                <button type="button" key={item.value} onClick={() => goToExplore(item.value)}>
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="home-hero-visual" aria-hidden="true">
            <div className="home-destination-panel">
              <MapPin size={28} />
              <span>Khám phá Việt Nam</span>
              <strong>Nhiều hành trình, một nơi để bắt đầu</strong>
            </div>
            <Compass className="home-compass" size={126} strokeWidth={1.2} />
          </div>
        </div>
      </section>

      <section className="home-ai-band">
        <div className="home-ai-content">
          <span className="home-ai-icon"><Sparkles size={24} /></span>
          <div>
            <strong>Chưa biết nên đi đâu?</strong>
            <p>Nhận gợi ý tour dựa trên sở thích và nhu cầu của bạn.</p>
          </div>
        </div>
        <Link to="/recommendations">Xem gợi ý<ArrowRight size={17} /></Link>
      </section>

      <section className="home-section">
        <div className="home-section-heading">
          <div>
            <span className="section-eyebrow">HÀNH TRÌNH MỚI</span>
            <h2>Tour nổi bật</h2>
            <p>Những tour mới được công bố từ các doanh nghiệp đang hoạt động.</p>
          </div>
          <Link to="/explore" className="section-link">Xem tất cả<ArrowRight size={16} /></Link>
        </div>

        {loading && (
          <div className="tour-grid" aria-label="Đang tải tour">
            {[0, 1, 2, 3].map((item) => (
              <div className="tour-card-skeleton" key={item} aria-hidden="true">
                <span /><div><i /><i /><i /></div>
              </div>
            ))}
          </div>
        )}

        {!loading && error && (
          <div className="customer-state customer-state-error" role="alert">
            <strong>Chưa thể tải tour</strong><p>{error}</p>
            <button type="button" onClick={loadTours}>Thử lại</button>
          </div>
        )}

        {!loading && !error && tours.length === 0 && (
          <div className="customer-state">
            <Compass size={30} /><strong>Chưa có tour đang được công bố</strong>
            <p>Hãy quay lại sau để xem những hành trình mới.</p>
          </div>
        )}

        {!loading && !error && tours.length > 0 && (
          <div className="tour-grid">
            {tours.map((tour) => <TourCard key={tour.id} tour={tour} />)}
          </div>
        )}
      </section>
    </main>
  );
}
