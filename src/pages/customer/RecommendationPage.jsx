import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  MapPin,
  Clock3,
  Wallet,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';

import { getPreferencesApi, getRecommendationsApi } from '../../api/recommendations.api';
import TravelPreferencesForm from '../../components/customer/TravelPreferencesForm';
import { formatCompatibilityScore, getPreferenceDifferences } from './recommendation-comparison';
import './customer-pages.css';

function formatPrice(value) {
  if (value === null || value === undefined || value === '') {
    return 'Liên hệ';
  }

  return `${Number(value).toLocaleString('vi-VN')} đ`;
}

function getTourFromRecommendation(item) {
  return item?.tour || item?.tourDeparture?.tour || item;
}

function getRecommendationScore(item) {
  return (
    item?.breakdown?.finalScore ??
    item?.finalScore ??
    item?.score ??
    item?.recommendationScore ??
    null
  );
}

function getDestination(tour) {
  return (
    tour?.destination?.name ||
    tour?.destinationName ||
    tour?.destination ||
    'Chưa cập nhật'
  );
}

function getDuration(tour) {
  return tour?.durationDays ?? tour?.duration ?? null;
}

function getPrice(tour) {
  return (
    tour?.minPrice ??
    tour?.sellingPrice ??
    tour?.price ??
    tour?.unitPrice ??
    null
  );
}

export default function RecommendationPage() {
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [meta, setMeta] = useState(null);
  const [savedPreferences, setSavedPreferences] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let mounted = true;

    async function loadRecommendations() {
      try {
        setLoading(true);
        setError('');
        const [response, preferences] = await Promise.all([
          getRecommendationsApi(),
          getPreferencesApi().catch(() => null),
        ]);

        if (!mounted) return;

        const items = Array.isArray(response)
          ? response
          : Array.isArray(response?.items)
            ? response.items
            : Array.isArray(response?.recommendations)
              ? response.recommendations
              : [];

        setRecommendations(items);
        setMeta(response?.meta || null);
        setSavedPreferences(preferences);
      } catch (err) {
        if (mounted) {
          setError(err.response?.data?.message || 'Không thể tải gợi ý tour.');
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadRecommendations();
    return () => {
      mounted = false;
    };
  }, [reloadKey]);

  return (
    <main className="page-container recommendation-page">
      <section className="recommendation-hero">
        <div className="recommendation-title">
          <Sparkles size={22} />
          <span>SMART RECOMMENDATION</span>
        </div>
        <h1>Tour được gợi ý dành cho bạn</h1>
        <p>
          Hệ thống phân tích sở thích, ngân sách, thời lượng và lịch sử tương tác
          để tìm những tour phù hợp.
        </p>
        {meta && (
          <p className="recommendation-method">
            {meta.algorithm === 'AI_EMBEDDING_HYBRID'
              ? 'Gợi ý cá nhân hóa bằng AI Hybrid. Điểm tương thích phản ánh mức độ phù hợp với sở thích và dữ liệu tour, không phải xác suất dự đoán.'
              : meta.personalized
                ? 'Rule-Based Fallback: điểm tương thích được tính từ dữ liệu tài khoản; đây không phải xác suất dự đoán của mô hình AI.'
                : 'Đề xuất phổ biến do tài khoản chưa có đủ tín hiệu cá nhân hóa.'}
          </p>
        )}
      </section>

      <section className="recommendation-preferences account-card">
        <div className="account-security-heading">
          <Sparkles size={22} />
          <div>
            <h2>Sở thích du lịch của bạn</h2>
            <p>Sở thích là ưu tiên xếp hạng, không phải bộ lọc bắt buộc. Tour gợi ý có thể khác điểm đến, ngân sách hoặc số ngày mong muốn.</p>
          </div>
        </div>
        <TravelPreferencesForm onSaved={() => setReloadKey((value) => value + 1)} />
      </section>

      <section className="recommendation-filter-choice" aria-label="Lọc tour theo tiêu chí">
        <p>Muốn giới hạn kết quả? Khám phá có bộ lọc điểm đến, giá khởi điểm và nhóm thời lượng (không phải số ngày chính xác).</p>
        <Link to="/explore" className="secondary-button">Lọc tour tại Khám phá <ArrowRight size={16} /></Link>
      </section>

      {!loading && !error && !savedPreferences && (
        <p className="recommendation-comparison-notice" role="status">Chưa tải được sở thích đã lưu để đối chiếu từng tour. Bạn vẫn có thể xem gợi ý và thử tải lại trang.</p>
      )}

      {loading && (
        <div className="state-message recommendation-state">
          <Sparkles size={24} />
          <p>Đang phân tích và tải gợi ý...</p>
        </div>
      )}

      {!loading && error && (
        <div className="state-message error-state recommendation-state">
          <p>{error}</p>
          <button type="button" className="secondary-button" onClick={() => setReloadKey((value) => value + 1)}>
            <RefreshCw size={16} />
            Thử lại
          </button>
        </div>
      )}

      {!loading && !error && recommendations.length === 0 && (
        <div className="state-message recommendation-empty">
          <Sparkles size={42} />
          <h2>Chưa có gợi ý phù hợp</h2>
          <p>
            {meta?.candidateCount === 0
              ? 'Hiện không có tour xuất bản nào còn lịch khởi hành và chỗ trống.'
              : 'Các tour đang mở bán đều thuộc lịch sử đã hoàn thành của bạn.'}
          </p>
          <Link to="/explore" className="primary-button">Khám phá tour</Link>
        </div>
      )}

      {!loading && !error && recommendations.length > 0 && (
        <section className="recommendation-grid">
          {recommendations.map((item, index) => {
            const tour = getTourFromRecommendation(item);
            const score = formatCompatibilityScore(getRecommendationScore(item));
            const differences = getPreferenceDifferences(tour, savedPreferences);
            const destination = getDestination(tour);
            const duration = getDuration(tour);
            const price = getPrice(tour);
            const companySlug = tour?.companySlug || tour?.company?.slug;
            const tourSlug = tour?.slug || tour?.tourSlug;
            const title = tour?.title || tour?.name || 'Tour du lịch';

            return (
              <article className="recommendation-card" key={item?.id || tour?.id || tour?.tourId || index}>
                <div className="recommendation-media">
                  {tour?.primaryImageUrl ? (
                    <img className="recommendation-image" src={tour.primaryImageUrl} alt={title} />
                  ) : (
                    <div className="recommendation-image-placeholder" aria-hidden="true">
                      <Sparkles size={32} />
                    </div>
                  )}
                </div>

                <div className="recommendation-card-top">
                  <span className="recommendation-rank">#{index + 1}</span>
                  {score !== null && (
                    <span className="recommendation-score" title="Điểm tổng hợp để xếp hạng, không phải tỷ lệ đáp ứng tất cả tiêu chí hay xác suất hài lòng.">
                      Điểm tương thích {score}
                    </span>
                  )}
                </div>

                <div className="recommendation-card-body">
                  <h2>{title}</h2>
                  <div className="recommendation-meta">
                    <span><MapPin size={16} />{destination}</span>
                    {duration && <span><Clock3 size={16} />{duration} ngày</span>}
                    {price !== null && <span><Wallet size={16} />{formatPrice(price)}</span>}
                  </div>
                  {differences.length > 0 && (
                    <div className="recommendation-differences">
                      <strong>So với sở thích đã lưu</strong>
                      <ul>{differences.map((difference) => <li key={difference}>{difference}</li>)}</ul>
                    </div>
                  )}
                  {item?.reason && (
                    <div className="recommendation-reason">
                      <Sparkles size={18} aria-hidden="true" />
                      <p>{item.reason}</p>
                    </div>
                  )}
                </div>

                {companySlug && tourSlug && (
                  <div className="recommendation-card-footer">
                    <Link to={`/tours/${companySlug}/${tourSlug}`} className="primary-button">
                      Xem tour <ArrowRight size={16} />
                    </Link>
                  </div>
                )}
              </article>
            );
          })}
        </section>
      )}
    </main>
  );
}
