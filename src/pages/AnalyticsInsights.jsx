import { barWidth, displayCount, sentimentLabels, validInsights } from './analytics-insights';
import './analytics-insights.css';

function InsightSection({ title, note, rows, empty, className, label, value }) {
  const maximum = Math.max(0, ...rows.map((row) => Number(row.count) || 0));
  return (
    <section className={`${className} sts-insight-section`}>
      <h2>{title}</h2>
      <p className="sts-insight-note">{note}</p>
      {rows.length === 0 ? <p className="sts-insight-empty">{empty}</p> : (
        <div className="sts-insight-list">
          {rows.map((row) => (
            <div className="sts-insight-row" key={row.key}>
              <div className="sts-insight-line"><span>{label(row)}</span><strong>{value(row)}</strong></div>
              <div className="sts-insight-track" aria-hidden="true"><span style={{ width: barWidth(row.count, maximum) }} /></div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default function AnalyticsInsights({ insights, className = '' }) {
  if (!validInsights(insights)) {
    return <p role="status" className="sts-insight-empty">Chưa có dữ liệu phân tích mở rộng.</p>;
  }
  const trend = insights.bookingTrend.map((row) => ({ key: row.month, name: row.month, count: row.bookingCount }));
  const destinations = insights.topDestinations.map((row) => ({
    key: row.destinationId, name: row.name, count: row.bookingCount,
  }));
  const sentiment = insights.sentiment;

  return (
    <>
      <InsightSection className={className} title="Xu hướng đặt tour" note="Số booking tạo theo tháng, mọi trạng thái · giờ Việt Nam" rows={trend} empty="Chưa có booking theo tháng." label={(row) => row.name} value={(row) => `${displayCount(row.count)} booking`} />
      <InsightSection className={className} title="Tour được quan tâm" note="Booking, lượt xem và số tài khoản đang yêu thích là ba chỉ số khác nhau" rows={insights.topTours.map((row) => ({ ...row, key: row.tourId, count: row.bookingCount }))} empty="Chưa có tương tác với tour." label={(row) => row.title} value={(row) => `${displayCount(row.bookingCount)} booking · ${displayCount(row.viewCount)} xem · ${displayCount(row.favoriteCount)} yêu thích`} />
      <InsightSection className={className} title="Điểm đến được đặt nhiều" note="Số booking của tour tại từng điểm đến, mọi trạng thái" rows={destinations} empty="Chưa có booking theo điểm đến." label={(row) => row.name} value={(row) => `${displayCount(row.count)} booking`} />
      <section className={`${className} sts-insight-section`}>
        <h2>Cảm xúc trong đánh giá</h2>
        <p className="sts-insight-note">{displayCount(sentiment.totalReviews)} đánh giá · {displayCount(sentiment.analyzedReviews)} đã phân tích · {displayCount(sentiment.unanalyzedReviews)} chưa phân tích. Tỷ lệ trên tổng đánh giá.</p>
        {sentiment.totalReviews === 0 ? <p className="sts-insight-empty">Chưa có đánh giá.</p> : (
          <div className="sts-insight-list">
            {sentiment.distribution.map((row) => (
              <div className="sts-insight-row" key={row.label}>
                <div className="sts-insight-line"><span>{sentimentLabels[row.label] || row.label}</span><strong>{displayCount(row.count)} · {Number.isFinite(row.percentage) ? `${row.percentage}%` : '—'}</strong></div>
                <div className="sts-insight-track" aria-hidden="true"><span style={{ width: barWidth(row.count, sentiment.totalReviews) }} /></div>
              </div>
            ))}
          </div>
        )}
      </section>
      <section className={`${className} sts-insight-section`}>
        <h2>Hành vi liên quan đến tour</h2>
        <p className="sts-insight-note">Số event gắn tour; lượt yêu thích là event, khác số tài khoản đang yêu thích.</p>
        <div className="sts-insight-list">
          <div className="sts-insight-line"><span>Xem tour</span><strong>{displayCount(insights.behavior?.viewEvents)}</strong></div>
          <div className="sts-insight-line"><span>Thêm yêu thích</span><strong>{displayCount(insights.behavior?.favoriteEvents)}</strong></div>
          <div className="sts-insight-line"><span>Bỏ yêu thích</span><strong>{displayCount(insights.behavior?.unfavoriteEvents)}</strong></div>
          <div className="sts-insight-line"><span>Tạo booking</span><strong>{displayCount(insights.behavior?.bookingEvents)}</strong></div>
        </div>
      </section>
    </>
  );
}
