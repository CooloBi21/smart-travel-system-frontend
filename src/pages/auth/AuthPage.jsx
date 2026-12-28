import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, LoaderCircle, LogIn, Plane, ShieldCheck, UserPlus } from 'lucide-react';

import { useAuth } from '../../context/useAuth';
import './auth-page.css';

export default function AuthPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, register } = useAuth();

  const [mode, setMode] = useState('login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});

  const [form, setForm] = useState({
    email: '',
    password: '',
    full_name: '',
    phone: '',
  });

  const handleChange = (event) => {
    setForm({
      ...form,
      [event.target.name]: event.target.value,
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    const nextErrors = {};
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) nextErrors.email = 'Email chưa đúng định dạng.';
    if (form.password.length < 8) nextErrors.password = 'Mật khẩu phải có ít nhất 8 ký tự.';
    if (mode === 'register' && form.full_name.trim().length < 2) nextErrors.full_name = 'Họ tên phải có ít nhất 2 ký tự.';
    if (mode === 'register' && form.phone && !/^[0-9+().\s-]{8,20}$/.test(form.phone.trim())) nextErrors.phone = 'Số điện thoại chưa hợp lệ.';
    if (Object.keys(nextErrors).length) {
      setFieldErrors(nextErrors);
      return;
    }
    setFieldErrors({});
    setLoading(true);

    try {
      if (mode === 'login') {
        const user = await login(
          form.email,
          form.password,
        );

        const requestedLocation = location.state?.from;
        const requestedPath = requestedLocation
          ? `${requestedLocation.pathname}${requestedLocation.search || ''}`
          : '';
        if (requestedPath && user?.roleCode === 'CUSTOMER' && !requestedPath.startsWith('/company') && !requestedPath.startsWith('/platform')) {
          navigate(requestedPath, { replace: true });
        } else if (user?.roleCode === 'COMPANY_ADMIN') {
          navigate('/company');
        } else if (user?.roleCode === 'PLATFORM_ADMIN') {
          navigate('/platform');
        } else {
          navigate('/');
        }

        return;
      }

      await register({
        email: form.email,
        password: form.password,
        fullName: form.full_name,
        phone: form.phone,
      });

      setMode('login');
      setForm((current) => ({ ...current, password: '' }));
      setSuccess('Đăng ký thành công. Vui lòng đăng nhập.');
    } catch (err) {
      const message =
        err.response?.data?.message ||
        err.message ||
        'Có lỗi xảy ra.';

      setError(
        Array.isArray(message)
          ? message.join(', ')
          : message,
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-intro" aria-label="Smart Travel System">
        <Link to="/" className="auth-brand"><span>STS</span><strong>Smart Travel System</strong></Link>
        <div className="auth-intro-copy">
          <span className="auth-intro-icon"><Plane size={28} /></span>
          <h1>Hành trình thông minh bắt đầu từ đây</h1>
          <p>Khám phá tour, quản lý booking và lưu lại trải nghiệm trong một tài khoản bảo mật.</p>
          <div className="auth-trust"><ShieldCheck size={18} /> Đăng nhập bằng tài khoản STS thực</div>
        </div>
      </section>
      <section className="auth-card">
        <div className="auth-header">
          <div className="auth-mobile-brand"><span>STS</span> Smart Travel System</div>
          <h1>
            {mode === 'login'
              ? 'Đăng nhập'
              : 'Tạo tài khoản'}
          </h1>

          <p>
            {mode === 'login'
              ? 'Đăng nhập để tiếp tục hành trình của bạn.'
              : 'Tạo tài khoản để bắt đầu khám phá STS.'}
          </p>
        </div>

        {error && (
          <div className="auth-message error" role="alert">
            {error}
          </div>
        )}
        {success && <div className="auth-message success" role="status">{success}</div>}

        <form
          className="auth-form"
          onSubmit={handleSubmit}
        >
          {mode === 'register' && (
            <>
              <label htmlFor="auth-full-name">
                <span>Họ và tên <em>*</em></span>
                <input
                  id="auth-full-name"
                  name="full_name"
                  value={form.full_name}
                  onChange={handleChange}
                  required
                  maxLength="150"
                  aria-invalid={Boolean(fieldErrors.full_name)}
                />
                {fieldErrors.full_name && <small>{fieldErrors.full_name}</small>}
              </label>

              <label htmlFor="auth-phone">
                <span>Số điện thoại</span>
                <input
                  id="auth-phone"
                  type="tel"
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  maxLength="30"
                  aria-invalid={Boolean(fieldErrors.phone)}
                />
                {fieldErrors.phone && <small>{fieldErrors.phone}</small>}
              </label>
            </>
          )}

          <label htmlFor="auth-email">
            <span>Email <em>*</em></span>
            <input
              id="auth-email"
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              required
              autoComplete="email"
              aria-invalid={Boolean(fieldErrors.email)}
            />
            {fieldErrors.email && <small>{fieldErrors.email}</small>}
          </label>

          <label htmlFor="auth-password">
            <span>Mật khẩu <em>*</em></span>
            <div className="auth-password-input">
            <input
              id="auth-password"
              type={showPassword ? 'text' : 'password'}
              name="password"
              value={form.password}
              onChange={handleChange}
              required
              minLength="8"
              maxLength="72"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              aria-invalid={Boolean(fieldErrors.password)}
            />
            <button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} title={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}>
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
            </div>
            {fieldErrors.password && <small>{fieldErrors.password}</small>}
          </label>

          <button
            className="primary-button auth-submit"
            type="submit"
            disabled={loading}
          >
            {loading ? <LoaderCircle size={17} className="spin" /> : mode === 'login' ? (
              <LogIn size={17} />
            ) : (
              <UserPlus size={17} />
            )}

            {loading
              ? 'Đang xử lý...'
              : mode === 'login'
                ? 'Đăng nhập'
                : 'Đăng ký'}
          </button>
        </form>

        <button
          type="button"
          className="auth-switch"
          onClick={() => {
            setMode(
              mode === 'login'
                ? 'register'
                : 'login',
            );
            setError('');
            setSuccess('');
            setFieldErrors({});
          }}
        >
          {mode === 'login'
            ? 'Chưa có tài khoản? Đăng ký'
            : 'Đã có tài khoản? Đăng nhập'}
        </button>
        <Link to="/" className="auth-home-link">Tiếp tục khám phá mà chưa đăng nhập</Link>
      </section>
    </main>
  );
}
