import { useCallback, useEffect, useState } from 'react';
import { MessageSquareText, RefreshCw, Star } from 'lucide-react';
import { getCompanyReviewsApi } from '../../api/reviews.api';
import { getSentimentLabel, getCompanySentimentClass, getSentimentModelName, formatConfidence } from '../review-sentiment.js';
import './company-pages.css';

function formatDate(value) {
  if (!value) return '—';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '—';

  return new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'Asia/Ho_Chi_Minh',
  }).format(date);
}

function RatingStars({ rating }) {
  return (
    <span
      className="company-review-stars"
      aria-label={`${rating} trên 5 sao`}
    >
      {'★'.repeat(Math.max(0, Math.min(5, Number(rating) || 0)))}
      <span className="company-review-stars-empty">
        {'★'.repeat(5 - Math.max(0, Math.min(5, Number(rating) || 0)))}
      </span>
      <span className="company-review-rating-number">
        {Number(rating) || 0}/5
      </span>
    </span>
  );
}

export default function CompanyReviewsPage() {
  const [data, setData] = useState({
    items: [],
    summary: {
      totalReviews: 0,
      averageRating: 0,
      ratingDistribution: {
        1: 0,
        2: 0,
        3: 0,
        4: 0,
        5: 0,
      },
    },
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchReviews = useCallback(async () => {
    try {
      const response = await getCompanyReviewsApi();

      setData({
        items: Array.isArray(response?.items)
          ? response.items
          : [],
        summary: response?.summary || {
          totalReviews: 0,
          averageRating: 0,
          ratingDistribution: {
            1: 0,
            2: 0,
            3: 0,
            4: 0,
            5: 0,
          },
        },
      });
      setError('');
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          'Không thể tải danh sách đánh giá. Vui lòng thử lại.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const loadReviews = useCallback(async () => {
    setLoading(true);
    await fetchReviews();
  }, [fetchReviews]);

  useEffect(() => {
    void Promise.resolve().then(fetchReviews);
  }, [fetchReviews]);

  const summary = data.summary;
  const distribution = summary.ratingDistribution || {};

  return (
    <div className="company-page-section company-reviews-page">
      <div className="company-page-header">
        <div>
          <h1>Đánh giá khách hàng</h1>
          <p>
            Theo dõi số sao và cảm xúc phân tích từ nội dung đánh giá.
          </p>
        </div>

        <button
          type="button"
          className="company-review-refresh"
          onClick={loadReviews}
          disabled={loading}
        >
          <RefreshCw size={16} />
          {loading ? 'Đang tải...' : 'Làm mới'}
        </button>
      </div>

      {error && (
        <div className="company-page-alert error" role="alert">
          <span>{error}</span>
          <button
            type="button"
            className="company-tour-retry"
            onClick={loadReviews}
            disabled={loading}
          >
            Thử lại
          </button>
        </div>
      )}

      {!error && (
        <>
          {Number(summary.totalReviews) > 0 ? <div className="company-review-summary">
            <div className="company-review-stat-card">
              <div className="company-review-stat-icon">
                <MessageSquareText size={21} />
              </div>
              <div>
                <p>Tổng lượt đánh giá</p>
                <strong>
                  {loading ? '—' : summary.totalReviews ?? 0}
                </strong>
              </div>
            </div>

            <div className="company-review-stat-card">
              <div className="company-review-stat-icon">
                <Star size={21} />
              </div>
              <div>
                <p>Điểm trung bình</p>
                <strong>
                  {loading
                    ? '—'
                    : Number(summary.totalReviews) > 0
                      ? `${Number(summary.averageRating).toFixed(1)} / 5`
                      : 'Chưa có đánh giá'}
                </strong>
              </div>
            </div>
          </div> : (
            <div className="company-review-empty-summary" role="status">
              <MessageSquareText size={17} />
              <span>{loading ? 'Đang tải thống kê đánh giá...' : 'Chưa có đánh giá để tổng hợp.'}</span>
            </div>
          )}

          {Number(summary.totalReviews) > 0 && <section className="company-review-distribution">
            <h2>Phân bố số sao</h2>

            {[5, 4, 3, 2, 1].map((rating) => {
              const count = Number(distribution[rating]) || 0;
              const percentage =
                summary.totalReviews > 0
                  ? (count / summary.totalReviews) * 100
                  : 0;

              return (
                <div className="company-review-distribution-row" key={rating}>
                  <span>{rating} sao</span>
                  <div className="company-review-progress">
                    <div
                      className="company-review-progress-fill"
                      style={{
                        width: `${Math.min(100, percentage)}%`,
                      }}
                    />
                  </div>
                  <span className="company-review-count">
                    {loading ? '—' : count}
                  </span>
                  <span className="company-review-percentage">
                    {loading ? '—' : `${percentage.toFixed(0)}%`}
                  </span>
                </div>
              );
            })}
          </section>}

          <section className="company-review-list">
            <div className="company-review-list-header">
              <h2>Danh sách đánh giá</h2>
              <span>
                {loading ? 'Đang tải dữ liệu' : `${data.items.length} đánh giá`}
              </span>
            </div>

            {loading ? (
              <div className="company-review-state">
                Đang tải danh sách đánh giá...
              </div>
            ) : data.items.length === 0 ? (
              <div className="company-review-state">
                <MessageSquareText size={32} />
                <strong>Chưa có đánh giá</strong>
                <p>
                  Đánh giá sẽ xuất hiện khi khách hàng hoàn thành
                  đặt tour và gửi phản hồi.
                </p>
              </div>
            ) : (
              <div className="company-review-table-wrapper">
                <table className="company-review-table">
                  <thead>
                    <tr>
                      <th>Khách hàng</th>
                      <th>Tour</th>
                      <th>Đánh giá</th>
                      <th>Nội dung</th>
                      <th>Phân tích cảm xúc</th>
                      <th>Ngày đánh giá</th>
                    </tr>
                  </thead>

                  <tbody>
                    {data.items.map((review) => (
                      <tr key={review.id}>
                        <td data-label="Khách hàng">
                          <div className="company-review-customer">
                            <strong>
                              {review.customerName || 'Khách hàng'}
                            </strong>
                            <span>{review.customerEmail || '—'}</span>
                          </div>
                        </td>

                        <td data-label="Tour">
                          <div className="company-review-tour">
                            <strong>{review.tourTitle || '—'}</strong>
                            <span>
                              Khởi hành: {formatDate(review.departureDate)}
                            </span>
                          </div>
                        </td>

                        <td data-label="Đánh giá">
                          <RatingStars rating={review.rating} />
                        </td>

                        <td data-label="Nội dung">
                          <div className="company-review-comment">
                            {review.comment || 'Không có nội dung'}
                          </div>
                        </td>

                        <td data-label="Cảm xúc">
                          <span
                            className={`company-review-sentiment ${getCompanySentimentClass(review.sentimentLabel)}`}
                          >
                            {getSentimentLabel(review.sentimentLabel)}
                          </span>
                          <div>
                            <small title={review.sentimentModelVersion || undefined}>
                              Model: {getSentimentModelName(review.sentimentModelVersion)}
                            </small>
                          </div>
                          <div>
                            <small>Điểm tin cậy: {formatConfidence(review.sentimentConfidence, review.sentimentModelVersion)}</small>
                          </div>
                        </td>

                        <td data-label="Ngày đánh giá">{formatDate(review.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
