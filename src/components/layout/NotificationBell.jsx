import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, ChevronLeft, ChevronRight, LoaderCircle, RefreshCw, X } from 'lucide-react';
import { useAuth } from '../../context/useAuth';
import { useRealtime } from '../../realtime/useRealtime';
import { getNotifications, markAllNotificationsRead, markNotificationRead } from '../../api/notifications.api';
import './notification-bell.css';

function displayTime(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleString('vi-VN');
}

export default function NotificationBell() {
  const { user, isAuthenticated } = useAuth();
  const token = isAuthenticated ? localStorage.getItem('token') : null;
  if (!token || user?.roleCode !== 'CUSTOMER') return null;
  return <NotificationInbox key={`${user.id}:${token}`} token={token} />;
}

function NotificationInbox({ token }) {
  const navigate = useNavigate();
  const { notificationRevision } = useRealtime();
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [inbox, setInbox] = useState({ items: [], total: 0, unreadCount: 0 });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const wrapper = useRef(null);
  const trigger = useRef(null);
  const request = useRef(0);
  const active = useRef(true);
  const currentSession = useCallback(() => active.current && localStorage.getItem('token') === token, [token]);

  const load = useCallback(async () => {
    if (!currentSession()) return;
    const version = ++request.current;
    try {
      const result = await getNotifications(page);
      if (!currentSession() || version !== request.current) return;
      const lastPage = Math.max(1, Math.ceil(result.total / 30));
      if (page > lastPage) { setPage(lastPage); return; }
      setInbox(result);
      setError('');
    } catch {
      if (currentSession() && version === request.current) setError('Không thể tải thông báo. Vui lòng thử lại.');
    } finally {
      if (currentSession() && version === request.current) setLoading(false);
    }
  }, [page, currentSession]);

  useEffect(() => {
    active.current = true;
    return () => { active.current = false; request.current += 1; };
  }, []);

  useEffect(() => {
    const initial = setTimeout(() => { void load(); }, 0);
    const timer = setInterval(() => { void load(); }, 30000);
    const favoriteChanged = () => { void load(); };
    window.addEventListener('sts-favorite-change', favoriteChanged);
    return () => { clearTimeout(initial); clearInterval(timer); window.removeEventListener('sts-favorite-change', favoriteChanged); };
  }, [load, open, notificationRevision]);

  useEffect(() => {
    if (!open) return undefined;
    const outside = (event) => { if (!wrapper.current?.contains(event.target)) setOpen(false); };
    const escape = (event) => {
      if (event.key === 'Escape') { setOpen(false); trigger.current?.focus(); }
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape); };
  }, [open]);

  const markAll = async () => {
    setSaving(true);
    try { await markAllNotificationsRead(); if (currentSession()) await load(); }
    catch { if (currentSession()) setError('Chưa thể đánh dấu thông báo đã đọc.'); }
    finally { if (currentSession()) setSaving(false); }
  };

  const visit = async (item) => {
    if (saving) return;
    setSaving(true);
    try {
      if (!item.readAt) await markNotificationRead(item.id);
      if (!currentSession()) return;
      setOpen(false);
      const href = /^\/(my-bookings|favorites|account|partners)(?:[/?#]|$)|^\/tours\//.test(item.href) ? item.href : '/my-bookings';
      navigate(href);
    } catch { if (currentSession()) setError('Chưa thể mở thông báo. Vui lòng thử lại.'); }
    finally { if (currentSession()) setSaving(false); }
  };

  const pages = Math.max(1, Math.ceil(inbox.total / 30));
  return <div className="sts-notification-bell" ref={wrapper}>
    <button type="button" ref={trigger} className="navbar-notification" title="Thông báo"
      aria-label={`Thông báo${inbox.unreadCount ? `, ${inbox.unreadCount} chưa đọc` : ''}`}
      aria-expanded={open} aria-controls="customer-notification-panel" onClick={() => { if (!open) setLoading(true); setOpen((value) => !value); }}>
      <Bell size={18} />
      {inbox.unreadCount > 0 && <span className="navbar-notification-count">{inbox.unreadCount > 99 ? '99+' : inbox.unreadCount}</span>}
    </button>
    {open && <section id="customer-notification-panel" className="sts-notification-panel" aria-label="Thông báo của tôi">
      <header className="sts-notification-header">
        <div><strong>Thông báo</strong><span>{inbox.unreadCount} chưa đọc · {inbox.total} thông báo</span></div>
        <div className="sts-notification-actions">
          <button type="button" onClick={markAll} disabled={saving || !inbox.unreadCount} title="Đánh dấu tất cả đã đọc" aria-label="Đánh dấu tất cả đã đọc"><CheckCheck size={18} /></button>
          <button type="button" onClick={() => { setLoading(true); void load(); }} disabled={loading} title="Làm mới" aria-label="Làm mới thông báo"><RefreshCw size={17} /></button>
          <button type="button" onClick={() => setOpen(false)} title="Đóng" aria-label="Đóng thông báo"><X size={18} /></button>
        </div>
      </header>
      {error && <p className="sts-notification-error" role="alert">{error}</p>}
      <div className="sts-notification-list" aria-busy={loading}>
        {loading && <p className="sts-notification-state" role="status"><LoaderCircle size={18} /> Đang tải thông báo...</p>}
        {!loading && !error && !inbox.items.length && <p className="sts-notification-state">Bạn chưa có thông báo nào.</p>}
        {!loading && inbox.items.map((item) => <button type="button" key={item.id} disabled={saving}
          className={`sts-notification-item${item.readAt ? '' : ' is-unread'}`} onClick={() => visit(item)}>
          <span className="sts-notification-dot" aria-label={item.readAt ? 'Đã đọc' : 'Chưa đọc'} />
          <span className="sts-notification-content"><strong>{item.title}</strong><span>{['PARTNER_APPROVED', 'PARTNER_INVITATION_RESENT'].includes(item.eventType) ? 'Mở hồ sơ hợp tác để xác nhận và kích hoạt quyền doanh nghiệp.' : item.message}</span>
            <time dateTime={item.createdAt}>{displayTime(item.createdAt)}</time></span>
        </button>)}
      </div>
      {inbox.total > 30 && <footer className="sts-notification-pagination">
        <button type="button" disabled={page <= 1 || loading} onClick={() => { setLoading(true); setPage((value) => value - 1); }} aria-label="Trang thông báo trước" title="Trang trước"><ChevronLeft size={18} /></button>
        <span>Trang {page} / {pages}</span>
        <button type="button" disabled={page >= pages || loading} onClick={() => { setLoading(true); setPage((value) => value + 1); }} aria-label="Trang thông báo sau" title="Trang sau"><ChevronRight size={18} /></button>
      </footer>}
    </section>}
  </div>;
}
