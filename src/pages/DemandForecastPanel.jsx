import { useEffect, useState } from 'react';
import { getCompanyForecastApi, getPlatformForecastApi } from '../api/analytics.api';
import { forecastDisplay, formatExpectedBookings, formatForecastDate } from './forecast-display';
import './demand-forecast.css';

export default function DemandForecastPanel({ scope, className = '' }) {
  const [result, setResult] = useState({ status: 'LOADING' });
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const fetchForecast = async () => {
      try {
        const data = await (scope === 'COMPANY' ? getCompanyForecastApi() : getPlatformForecastApi());
        if (!cancelled) setResult(forecastDisplay(data, scope));
      } catch {
        if (!cancelled) setResult({ status: 'ERROR', message: 'Không thể tải dự báo. Các thống kê khác không bị ảnh hưởng.' });
      }
    };
    fetchForecast();
    return () => { cancelled = true; };
  }, [scope, reload]);

  const refresh = () => {
    setResult({ status: 'LOADING' });
    setReload(value => value + 1);
  };

  const compactState = ['DISABLED', 'INSUFFICIENT_DATA', 'UNAVAILABLE'].includes(result.status);
  const canRefresh = ['READY', 'ERROR'].includes(result.status);

  return (
    <section className={`${className} sts-demand-forecast${compactState ? ' is-compact' : ''}`} aria-label="Dự báo nhu cầu đặt tour">
      <div className="sts-forecast-heading">
        <div>
          <h2>Dự báo nhu cầu đặt tour</h2>
        </div>
        {result.status === 'DISABLED' && <span className="sts-forecast-status-badge">Tạm tắt</span>}
        {canRefresh && <button type="button" onClick={refresh} disabled={result.status === 'LOADING'}>Làm mới dự báo</button>}
      </div>
      {result.status === 'LOADING' ? <p role="status">Đang tải dự báo...</p> :
        result.status === 'DISABLED' ? null :
        result.status !== 'READY' ? <p role={result.status === 'ERROR' ? 'alert' : 'status'}>{result.message}</p> : (
          <>
            <p className="sts-forecast-warning">Dự báo thử nghiệm từ dữ liệu mô phỏng; độ tin cậy hạn chế. Không phải dự báo thị trường theo thời gian thực.</p>
            <p>Phạm vi: {scope === 'COMPANY' ? `Doanh nghiệp #${result.companyId}` : 'Toàn nền tảng'}</p>
            <div className="sts-forecast-summary">
              <div><span>Booking kỳ vọng trong 7 ngày</span><strong>{formatExpectedBookings(result.forecast.expectedBookings)}</strong><small>{formatForecastDate(result.forecast.start)} – {formatForecastDate(result.forecast.end)}</small></div>
              <div><span>Booking lịch sử (159 ngày)</span><strong>{result.history.bookings}</strong><small>{result.history.zeroDays} ngày không phát sinh booking</small></div>
            </div>
            <p>Khoảng lịch sử: {formatForecastDate(result.coverage.start)} – {formatForecastDate(result.coverage.end)}. Múi giờ Việt Nam.</p>
            <p>Phương pháp: Historical Mean (trung bình lịch sử). Tính số booking được tạo, bao gồm mọi trạng thái, không phải số khách hoặc doanh thu.</p>
            <table className="sts-forecast-table">
              <thead><tr><th scope="col">Ngày dự báo mô phỏng</th><th scope="col">Booking kỳ vọng</th></tr></thead>
              <tbody>{result.forecast.daily.map(row => <tr key={row.date}><td>{formatForecastDate(row.date)}</td><td>{formatExpectedBookings(row.expectedBookings)}</td></tr>)}</tbody>
            </table>
            <small>Giá trị là kỳ vọng thống kê, không phải số booking đảm bảo. Tổng được tính trước khi làm tròn. Chưa có khoảng dự báo được hiệu chỉnh.</small>
          </>
        )}
    </section>
  );
}
