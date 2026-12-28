import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { activatePartner, activateMyPartnerApplication, getMyPartnerApplication, partnerError } from '../../api/partners.api';
import { useAuth } from '../../context/useAuth';
import './auth-page.css';

function ActivationForm({ token, account, onSuccess }) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    setError('');
    if (token && password !== confirm) {
      setError('Mật khẩu xác nhận không khớp.');
      return;
    }
    if (!token && !consent) return;
    setBusy(true);
    try {
      if (token) await activatePartner({ token, password });
      else await activateMyPartnerApplication({ password });
      setPassword('');
      setConfirm('');
      onSuccess();
    } catch (err) {
      setError(partnerError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="auth-form" onSubmit={submit}>
      {account ? (
        <>
          <div className="auth-message success">
            <strong>Hồ sơ đã được chấp thuận</strong>
            <p>{account.company_name}</p>
          </div>
          <label>Email tài khoản<input type="email" value={account.email || ''} readOnly /></label>
          <p>Sau khi kích hoạt, bạn sẽ dùng chính tài khoản hiện tại để quản lý doanh nghiệp. Mật khẩu không thay đổi; quyền đặt tour dành riêng cho khách hàng sẽ không còn khả dụng.</p>
        </>
      ) : (
        <p>Nhập mật khẩu hiện tại của tài khoản STS. Nếu đây là hồ sơ doanh nghiệp cũ chưa có tài khoản STS, hãy đặt mật khẩu mới.</p>
      )}
      {error && <div className="auth-message error" role="alert">{error}</div>}
      <label>
        {account ? 'Mật khẩu hiện tại' : 'Mật khẩu'}
        <input type="password" autoComplete="current-password" required minLength={8} maxLength={72}
          value={password} onChange={(event) => setPassword(event.target.value)} disabled={busy} />
      </label>
      {token ? (
        <label>Xác nhận mật khẩu
          <input type="password" autoComplete="new-password" required minLength={8} maxLength={72}
            value={confirm} onChange={(event) => setConfirm(event.target.value)} disabled={busy} />
        </label>
      ) : (
        <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
          <input type="checkbox" required checked={consent} disabled={busy}
            style={{ width: 18, minHeight: 18, flexShrink: 0 }}
            onChange={(event) => setConsent(event.target.checked)} />
          Tôi đồng ý chuyển tài khoản hiện tại sang tài khoản doanh nghiệp.
        </label>
      )}
      <button className="primary-button auth-submit" disabled={busy || (!token && !consent)}>
        {busy ? 'Đang kích hoạt…' : 'Kích hoạt tài khoản doanh nghiệp'}
      </button>
    </form>
  );
}

function AccountActivation({ user, onSuccess }) {
  const [state, setState] = useState({ loading: true, application: null, error: '' });
  useEffect(() => {
    let cancelled = false;
    getMyPartnerApplication()
      .then(application => {
        if (!cancelled) setState({ loading: false, application, error: '' });
      })
      .catch(error => {
        if (!cancelled) setState({ loading: false, application: null, error: partnerError(error) });
      });
    return () => { cancelled = true; };
  }, []);
  if (state.loading) return <p role="status">Đang kiểm tra hồ sơ…</p>;
  if (state.error) return <p className="auth-message error" role="alert">{state.error}</p>;
  if (state.application?.status !== 'APPROVED') {
    return <p className="auth-message error" role="status">Hồ sơ chưa được chấp thuận để kích hoạt. Vui lòng kiểm tra kết quả xét duyệt.</p>;
  }
  return <ActivationForm account={{ ...state.application, email: user.email }} onSuccess={onSuccess} />;
}

export default function PartnerActivationPage() {
  const { user, isAuthenticated, loading, logout } = useAuth();
  const location = useLocation();
  const [token] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get('token') || '');
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (window.location.hash) window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
  }, []);

  const onSuccess = () => {
    setDone(true);
    logout();
  };

  return (
    <main className="partner-activation">
      <section className="auth-card">
        <h1>Kích hoạt tài khoản đối tác</h1>
        {done ? (
          <div className="auth-message success" role="status">
            <strong>Kích hoạt tài khoản thành công!</strong>
            <p>Bạn có thể đăng nhập để bắt đầu quản lý doanh nghiệp trên STS.</p>
            <Link to="/auth" className="primary-button auth-submit">Đăng nhập</Link>
          </div>
        ) : token ? (
          <ActivationForm token={token} onSuccess={onSuccess} />
        ) : loading ? (
          <p role="status">Đang xác thực…</p>
        ) : !isAuthenticated ? (
          <>
            <p>Vui lòng đăng nhập bằng tài khoản đã gửi hồ sơ hợp tác.</p>
            <Link className="primary-button auth-submit" to="/auth" state={{ from: location }}>Đăng nhập</Link>
          </>
        ) : user?.roleCode === 'CUSTOMER' ? (
          <AccountActivation key={user.id} user={user} onSuccess={onSuccess} />
        ) : (
          <p role="status">Tài khoản hiện tại không cần kích hoạt quyền doanh nghiệp.</p>
        )}
        {!done && <Link className="auth-home-link" to="/partners">Quay lại hồ sơ hợp tác</Link>}
      </section>
    </main>
  );
}
