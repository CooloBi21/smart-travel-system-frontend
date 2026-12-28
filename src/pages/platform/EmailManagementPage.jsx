import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, RefreshCw, RotateCcw, Search } from 'lucide-react';
import PageContainer from '../../components/layout/PageContainer';
import {
  getEmailNotificationApi,
  getEmailNotificationsApi,
  getEmailSummaryApi,
  retryEmailNotificationApi,
} from '../../api/email-notifications.api';
import './platform-pages.css';
import './email-management.css';

const STATUS_LABELS = {
  PENDING: 'Đang chờ', PROCESSING: 'Đang xử lý', RETRY_WAIT: 'Chờ gửi lại',
  ACCEPTED: 'API đã tiếp nhận', BLOCKED: 'Bị chặn', FAILED: 'Thất bại', UNKNOWN: 'Chưa xác định',
};
const TYPE_LABELS = { WELCOME: 'Chào mừng', BOOKING_CONFIRMATION: 'Xác nhận booking', PARTNER_APPROVED:'Duyệt đối tác',PARTNER_NEED_INFO:'Bổ sung hồ sơ',PARTNER_REJECTED:'Từ chối đối tác',PARTNER_CONTACT:'Liên hệ đối tác' };
const STATUS_ORDER = ['PENDING', 'PROCESSING', 'ACCEPTED', 'RETRY_WAIT', 'FAILED', 'BLOCKED', 'UNKNOWN'];

function countStatuses(counts, statuses) {
  return statuses.reduce((total, status) => total + (Number(counts?.[status]) || 0), 0);
}

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' }).format(date);
}

export default function EmailManagementPage() {
  const [summary, setSummary] = useState(null);
  const [result, setResult] = useState({ rows: [], total: 0, pageCount: 0 });
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [type, setType] = useState('');
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => { setPage(1); setSearch(searchInput.trim()); }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [nextSummary, nextRows] = await Promise.all([
        getEmailSummaryApi(),
        getEmailNotificationsApi({ page, pageSize: 20, search, status: status || undefined, type: type || undefined }),
      ]);
      setSummary(nextSummary);
      setResult(nextRows);
    } catch (err) {
      setError(err?.response?.data?.message || 'Không thể tải dữ liệu quản lý email.');
    } finally {
      setLoading(false);
    }
  }, [page, search, status, type]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const openDetails = async (id) => {
    setError('');
    try { setSelected(await getEmailNotificationApi(id)); }
    catch (err) { setError(err?.response?.data?.message || 'Không thể tải chi tiết email.'); }
  };

  const retry = async (row) => {
    setBusyId(row.id); setError(''); setNotice('');
    try {
      await retryEmailNotificationApi(row.id);
      setNotice(`Email #${row.id} đã được đưa lại vào hàng chờ.`);
      if (selected?.id === row.id) await openDetails(row.id);
      await load();
    } catch (err) {
      setError(err?.response?.data?.message || 'Không thể gửi lại email này.');
    } finally { setBusyId(null); }
  };

  return <PageContainer>
    <div className="email-management-page">
      <header className="platform-page-header">
        <div><span className="platform-page-eyebrow">PLATFORM ADMIN</span><h1>Quản lý email</h1><p>Theo dõi trạng thái xử lý thông báo email.</p></div>
        <button className="platform-refresh-button" type="button" onClick={() => void load()} disabled={loading} title="Làm mới"><RefreshCw size={16} /> Làm mới</button>
      </header>
      {error && <div className="platform-error" role="alert">{Array.isArray(error) ? error.join(', ') : error}</div>}
      {notice && <div className="email-management-notice" role="status">{notice}</div>}
      <section className="email-management-stats" aria-label="Thống kê email">
        <div className="platform-stat-card"><span>Tổng email</span><strong>{summary?.total ?? '—'}</strong></div>
        <div className="platform-stat-card"><span>Đang xử lý</span><strong>{summary?.counts ? countStatuses(summary.counts, ['PENDING', 'PROCESSING', 'RETRY_WAIT']) : '—'}</strong></div>
        <div className="platform-stat-card"><span>API đã tiếp nhận</span><strong>{summary?.counts?.ACCEPTED ?? '—'}</strong></div>
        <div className="platform-stat-card"><span>Lỗi / bị chặn</span><strong>{summary?.counts ? countStatuses(summary.counts, ['FAILED', 'BLOCKED']) : '—'}</strong></div>
      </section>
      <section className="platform-section email-management-section">
        <div className="email-management-toolbar">
          <label className="email-management-search"><Search size={17} /><input type="search" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Email, mã sự kiện hoặc booking" aria-label="Tìm email" /></label>
          <select aria-label="Lọc trạng thái" value={status} onChange={(event) => { setPage(1); setStatus(event.target.value); }}><option value="">Tất cả trạng thái</option>{STATUS_ORDER.map((key) => <option value={key} key={key}>{STATUS_LABELS[key]}</option>)}</select>
          <select aria-label="Lọc loại email" value={type} onChange={(event) => { setPage(1); setType(event.target.value); }}><option value="">Tất cả loại email</option><option value="WELCOME">Chào mừng</option><option value="BOOKING_CONFIRMATION">Xác nhận booking</option><option value="PARTNER_APPROVED">Duyệt đối tác</option><option value="PARTNER_NEED_INFO">Bổ sung hồ sơ</option><option value="PARTNER_REJECTED">Từ chối đối tác</option><option value="PARTNER_CONTACT">Liên hệ đối tác</option></select>
        </div>
        {loading ? <div className="email-management-state" role="status">Đang tải danh sách…</div>
          : result.rows.length === 0 ? <div className="email-management-state">Không có email phù hợp.</div>
            : <div className="platform-table-wrapper"><table className="platform-table email-management-table"><thead><tr><th>ID</th><th>Loại</th><th>Người nhận</th><th>Booking</th><th>Trạng thái</th><th>Lần thử</th><th>Thời điểm</th><th>Thao tác</th></tr></thead><tbody>{result.rows.map((row) => <tr key={row.id}>
              <td data-label="ID">#{row.id}</td><td data-label="Loại">{TYPE_LABELS[row.event_type] || row.event_type}</td><td data-label="Người nhận">{row.recipient}</td><td data-label="Booking">{row.booking_id ? `#${row.booking_id}` : '—'}</td>
              <td data-label="Trạng thái"><span className={`email-status email-status-${String(row.status).toLowerCase()}`}>{STATUS_LABELS[row.status] || row.status}</span></td><td data-label="Lần thử">{row.attempt_count}</td><td data-label="Thời điểm">{formatDate(row.created_at)}</td>
              <td data-label="Thao tác"><div className="email-management-actions"><button className="platform-action-button" type="button" onClick={() => void openDetails(row.id)}>Chi tiết</button>{row.retry_eligible && <button className="platform-action-button" type="button" disabled={busyId === row.id} onClick={() => void retry(row)} title="Đưa lại vào hàng chờ"><RotateCcw size={15} /> Thử lại</button>}</div></td>
            </tr>)}</tbody></table></div>}
        <footer className="email-management-pagination"><span>{result.total} email · Trang {page} / {Math.max(result.pageCount || 1, 1)}</span><div><button className="platform-action-button" type="button" disabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)} aria-label="Trang trước"><ChevronLeft size={17} /></button><button className="platform-action-button" type="button" disabled={page >= result.pageCount || loading} onClick={() => setPage((value) => value + 1)} aria-label="Trang sau"><ChevronRight size={17} /></button></div></footer>
      </section>
      {selected && <div className="email-detail-backdrop" role="presentation" onClick={() => setSelected(null)}><section className="email-detail-panel" role="dialog" aria-modal="true" aria-labelledby="email-detail-title" onClick={(event) => event.stopPropagation()}>
        <header><h2 id="email-detail-title">Email #{selected.id}</h2><button className="platform-action-button" type="button" onClick={() => setSelected(null)}>Đóng</button></header>
        <dl><dt>Loại</dt><dd>{TYPE_LABELS[selected.event_type] || selected.event_type}</dd><dt>Người nhận</dt><dd>{selected.recipient}</dd><dt>Booking</dt><dd>{selected.booking_id ? `#${selected.booking_id}` : '—'}</dd><dt>Trạng thái</dt><dd>{STATUS_LABELS[selected.status] || selected.status}</dd><dt>Provider</dt><dd>{selected.provider}</dd><dt>Chế độ thử nghiệm</dt><dd>{selected.test_mode ? 'Có' : 'Không'}</dd><dt>Mã tiếp nhận</dt><dd>{selected.provider_message_id || '—'}</dd><dt>Lỗi gần nhất</dt><dd>{selected.last_error_summary || '—'}</dd><dt>Lần thử gần nhất</dt><dd>{formatDate(selected.last_attempt_at)}</dd><dt>Lịch thử lại</dt><dd>{formatDate(selected.next_retry_at)}</dd><dt>Ngày tạo</dt><dd>{formatDate(selected.created_at)}</dd></dl>
        {selected.retry_eligible && <button className="platform-primary-button" type="button" disabled={busyId === selected.id} onClick={() => void retry(selected)}><RotateCcw size={16} /> Đưa lại vào hàng chờ</button>}
      </section></div>}
    </div>
  </PageContainer>;
}
