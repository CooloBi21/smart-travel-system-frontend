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

function formatMonth(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}$/.test(value)) return '—';
  const [year, month] = value.split('-');
  return `${month}/${year.slice(2)}`;
}

function bookingAxis(maximum) {
  if (maximum <= 0) return { maximum: 1, ticks: [1, 0] };

  const rawStep = maximum / 4;
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const normalized = rawStep / magnitude;
  const factor = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10;
  const step = Math.max(1, factor * magnitude);
  const axisMaximum = Math.ceil(maximum / step) * step;
  const tickCount = Math.round(axisMaximum / step);

  return {
    maximum: axisMaximum,
    ticks: Array.from({ length: tickCount + 1 }, (_, index) => axisMaximum - index * step),
  };
}

function BookingTrendChart({ rows, className }) {
  const values = rows.map((row) => Math.max(0, Number(row.bookingCount) || 0));
  const maximum = Math.max(0, ...values);
  const axis = bookingAxis(maximum);

  return <section className={`${className} sts-insight-section sts-booking-trend`}>
    <h2>Xu hướng đặt tour</h2>
    <p className="sts-insight-note">Số booking tạo theo tháng, mọi trạng thái · giờ Việt Nam</p>
    {rows.length === 0 ? <p className="sts-insight-empty">Chưa có booking theo tháng.</p> : (
      <div className="sts-booking-chart" role="img" aria-label="Biểu đồ cột số booking được tạo theo tháng">
        <div className="sts-booking-chart__scale" aria-hidden="true">
          {axis.ticks.map((tick) => <span key={tick}>{displayCount(tick)}</span>)}
        </div>
        <div className="sts-booking-chart__scroll">
          <div className="sts-booking-chart__content" style={{ minWidth: `${Math.max(320, rows.length * 56)}px` }}>
            <div className="sts-booking-chart__plot">
              <div className="sts-booking-chart__grid" aria-hidden="true">
                {axis.ticks.map((tick) => <span key={tick} style={{ top: `${100 - (tick / axis.maximum * 100)}%` }} />)}
              </div>
              <div className="sts-booking-chart__columns" style={{ gridTemplateColumns: `repeat(${rows.length}, minmax(0, 1fr))` }}>
                {rows.map((row, index) => {
                  const count = values[index];
                  const barHeight = Math.min(100, count / axis.maximum * 100);
                  return <div className="sts-booking-chart__column" key={row.month} style={{ '--bar-height': `${barHeight}%` }} title={`${row.month}: ${displayCount(count)} booking`}>
                    <strong>{displayCount(count)}</strong>
                    <span className="sts-booking-chart__bar" aria-hidden="true" />
                  </div>;
                })}
              </div>
            </div>
            <div className="sts-booking-chart__months" style={{ gridTemplateColumns: `repeat(${rows.length}, minmax(0, 1fr))` }} aria-hidden="true">
              {rows.map((row) => <span key={row.month}>{formatMonth(row.month)}</span>)}
            </div>
          </div>
        </div>
      </div>
    )}
    <p className="sts-insight-chart-unit">Đơn vị: booking · trục dọc bắt đầu từ 0</p>
  </section>;
}

function TopToursTable({ rows, className }) {
  return <section className={`${className} sts-insight-section`}>
    <h2>Tour được quan tâm</h2>
    <p className="sts-insight-note">Booking, lượt xem và số tài khoản đang yêu thích là ba chỉ số khác nhau.</p>
    {rows.length === 0 ? <p className="sts-insight-empty">Chưa có tương tác với tour.</p> : <div className="sts-insight-table-wrap">
      <table className="sts-insight-table">
        <thead><tr><th>Tour</th><th>Booking</th><th>Lượt xem</th><th>Tài khoản yêu thích</th></tr></thead>
        <tbody>{rows.map((row) => <tr key={row.tourId}>
          <th scope="row">{row.title}</th>
          <td>{displayCount(row.bookingCount)}</td>
          <td>{displayCount(row.viewCount)}</td>
          <td>{displayCount(row.favoriteCount)}</td>
        </tr>)}</tbody>
      </table>
    </div>}
  </section>;
}

export default function AnalyticsInsights({ insights, className = '', includeTrend = true, behaviorTitle = 'Hành vi liên quan đến tour' }) {
  if (!validInsights(insights)) {
    return <p role="status" className="sts-insight-empty">Chưa có dữ liệu phân tích mở rộng.</p>;
  }
  const destinations = insights.topDestinations.map((row) => ({
    key: row.destinationId, name: row.name, count: row.bookingCount,
  }));
  const sentiment = insights.sentiment;
  const totalReviews = Math.max(0, Number(sentiment.totalReviews) || 0);
  const analyzedReviews = Math.max(0, Number(sentiment.analyzedReviews) || 0);
  const unanalyzedReviews = Math.max(0, Number(sentiment.unanalyzedReviews) || 0);
  const coverage = totalReviews > 0 ? analyzedReviews / totalReviews * 100 : 0;
  const sentimentRows = sentiment.distribution.filter((row) => row.label !== 'UNANALYZED');

  return (
    <>
      {includeTrend && <BookingTrendChart className={className} rows={insights.bookingTrend} />}
      <TopToursTable className={className} rows={insights.topTours} />
      <InsightSection className={className} title="Điểm đến được đặt nhiều" note="Số booking của tour tại từng điểm đến, mọi trạng thái" rows={destinations} empty="Chưa có booking theo điểm đến." label={(row) => row.name} value={(row) => `${displayCount(row.count)} booking`} />
      <section className={`${className} sts-insight-section`}>
        <h2>Cảm xúc trong đánh giá</h2>
        {totalReviews === 0 ? <p className="sts-insight-empty">Chưa có đánh giá để phân tích.</p> : (
          <>
            <div className="sts-sentiment-coverage">
              <div className="sts-insight-line"><span>Độ bao phủ phân tích</span><strong>{displayCount(analyzedReviews)} / {displayCount(totalReviews)} · {coverage.toFixed(1)}%</strong></div>
              <div className="sts-insight-track" aria-hidden="true"><span style={{ width: `${Math.min(100, coverage)}%` }} /></div>
              <small>{displayCount(unanalyzedReviews)} đánh giá chưa phân tích</small>
            </div>
            {analyzedReviews === 0 ? <p className="sts-sentiment-empty">Chưa có đánh giá được phân tích. Phân bố cảm xúc sẽ xuất hiện khi có kết quả.</p> : (
              <>
                <p className="sts-insight-note">Phân bố dưới đây tính trên {displayCount(analyzedReviews)} đánh giá đã phân tích; không suy cảm xúc từ số sao.</p>
                <div className="sts-insight-list">
                  {sentimentRows.map((row) => {
                    const count = Math.max(0, Number(row.count) || 0);
                    const percentage = count / analyzedReviews * 100;
                    return <div className={`sts-insight-row sts-sentiment-row--${String(row.label).toLowerCase()}`} key={row.label}>
                      <div className="sts-insight-line"><span>{sentimentLabels[row.label] || row.label}</span><strong>{displayCount(count)} · {percentage.toFixed(1).replace(/\.0$/, '')}%</strong></div>
                      <div className="sts-insight-track" aria-hidden="true"><span style={{ width: barWidth(count, analyzedReviews) }} /></div>
                    </div>;
                  })}
                </div>
              </>
            )}
          </>
        )}
      </section>
      <section className={`${className} sts-insight-section`}>
        <h2>{behaviorTitle}</h2>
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
