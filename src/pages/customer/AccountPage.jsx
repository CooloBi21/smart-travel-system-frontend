import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Eye, EyeOff, KeyRound, LoaderCircle, Mail, Save, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

import {
  changeMyPasswordApi,
  getMeApi,
  updateMyProfileApi,
} from '../../api/auth.api';
import TravelPreferencesForm from '../../components/customer/TravelPreferencesForm';
import { useAuth } from '../../context/useAuth';
import './customer-pages.css';

const profileFormFrom = (user) => ({
  fullName: user?.fullName || '',
  phone: user?.phone || '',
  avatarUrl: user?.avatarUrl || '',
});

const EMPTY_PASSWORD_FORM = {
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
};

function apiMessage(error, fallback) {
  const message = error?.response?.data?.message;
  return Array.isArray(message) ? message.join(', ') : message || fallback;
}

export default function AccountPage() {
  const { updateCurrentUser } = useAuth();
  const [user, setUser] = useState(null);
  const [profileForm, setProfileForm] = useState(profileFormFrom(null));
  const [passwordForm, setPasswordForm] = useState(EMPTY_PASSWORD_FORM);
  const [loading, setLoading] = useState(true);
  const [profileSaving, setProfileSaving] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [profileMessage, setProfileMessage] = useState({ type: '', text: '' });
  const [passwordMessage, setPasswordMessage] = useState({ type: '', text: '' });
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [visiblePasswords, setVisiblePasswords] = useState({ current: false, next: false, confirm: false });

  const loadProfile = useCallback(async () => {
    try {
      setLoading(true);
      setLoadError('');
      const response = await getMeApi();
      const loadedUser = response?.user || response;
      setUser(loadedUser);
      setProfileForm(profileFormFrom(loadedUser));
      setAvatarFailed(false);
      updateCurrentUser(loadedUser);
    } catch (error) {
      setLoadError(apiMessage(error, 'Không thể tải thông tin tài khoản.'));
    } finally {
      setLoading(false);
    }
  }, [updateCurrentUser]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadProfile();
  }, [loadProfile]);

  const handleProfileSubmit = async (event) => {
    event.preventDefault();
    setProfileSaving(true);
    setProfileMessage({ type: '', text: '' });
    try {
      if (profileForm.fullName.trim().length < 2) {
        setProfileMessage({ type: 'error', text: 'Họ tên phải có ít nhất 2 ký tự.' });
        return;
      }
      const updatedUser = await updateMyProfileApi(profileForm);
      setUser(updatedUser);
      setProfileForm(profileFormFrom(updatedUser));
      setAvatarFailed(false);
      updateCurrentUser(updatedUser);
      setProfileMessage({ type: 'success', text: 'Đã cập nhật hồ sơ.' });
    } catch (error) {
      setProfileMessage({ type: 'error', text: apiMessage(error, 'Không thể cập nhật hồ sơ.') });
    } finally {
      setProfileSaving(false);
    }
  };

  const handlePasswordSubmit = async (event) => {
    event.preventDefault();
    setPasswordMessage({ type: '', text: '' });
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordMessage({ type: 'error', text: 'Mật khẩu xác nhận không khớp.' });
      return;
    }

    setPasswordSaving(true);
    try {
      await changeMyPasswordApi({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      setPasswordForm(EMPTY_PASSWORD_FORM);
      setPasswordMessage({ type: 'success', text: 'Đổi mật khẩu thành công.' });
    } catch (error) {
      setPasswordMessage({ type: 'error', text: apiMessage(error, 'Không thể đổi mật khẩu.') });
    } finally {
      setPasswordSaving(false);
    }
  };

  if (loading) {
    return <main className="page-container account-page"><div className="account-page-loading"><LoaderCircle size={20} className="spin" />Đang tải thông tin tài khoản...</div></main>;
  }

  if (loadError || !user) {
    return <main className="page-container account-page"><div className="error-state"><h1>Không thể tải tài khoản</h1><p>{loadError || 'Không có dữ liệu tài khoản.'}</p><button type="button" className="primary-button" onClick={loadProfile}>Thử lại</button></div></main>;
  }

  const avatarLetter = user.fullName?.trim().charAt(0).toUpperCase() || 'U';
  const togglePassword = (field) => setVisiblePasswords((current) => ({ ...current, [field]: !current[field] }));

  return (
    <main className="page-container account-page">
      <Link to="/" className="back-link"><ArrowLeft size={18} />Về trang chủ</Link>
      <section className="account-card">
        <div className="account-security-heading"><Save size={22} /><div><h2>Sở thích du lịch</h2><p>Dữ liệu này được dùng cùng lịch sử booking, đánh giá và tour yêu thích để xếp hạng gợi ý.</p></div></div>
        <TravelPreferencesForm />
      </section>

      <section className="account-card">
        <div className="account-page-heading">
          <div className="account-page-avatar">{user.avatarUrl && !avatarFailed ? <img src={user.avatarUrl} alt={`Ảnh đại diện ${user.fullName}`} onError={() => setAvatarFailed(true)} /> : avatarLetter}</div>
          <div><span className="section-eyebrow">MY ACCOUNT</span><h1>Thông tin tài khoản</h1><p>Cập nhật hồ sơ và bảo mật tài khoản của bạn.</p></div>
        </div>
        <form className="account-form" onSubmit={handleProfileSubmit}>
          <div className="account-form-grid">
            <label><span>Họ và tên <em>*</em></span><input value={profileForm.fullName} onChange={(event) => setProfileForm((current) => ({ ...current, fullName: event.target.value }))} minLength={2} maxLength={150} required disabled={profileSaving} /></label>
            <label><span>Email đăng nhập <Mail size={14} /></span><input value={user.email || ''} readOnly aria-describedby="account-email-note" /><small id="account-email-note">Email không thể thay đổi tại đây.</small></label>
            <label>Số điện thoại<input value={profileForm.phone} onChange={(event) => setProfileForm((current) => ({ ...current, phone: event.target.value }))} maxLength={30} disabled={profileSaving} /></label>
            <label>URL ảnh đại diện<input type="url" value={profileForm.avatarUrl} onChange={(event) => { setAvatarFailed(false); setProfileForm((current) => ({ ...current, avatarUrl: event.target.value })); }} maxLength={2048} placeholder="https://example.com/avatar.jpg" disabled={profileSaving} /></label>
          </div>
          {profileMessage.text && <div className={`account-feedback ${profileMessage.type}`} role={profileMessage.type === 'error' ? 'alert' : 'status'}>{profileMessage.text}</div>}
          <button type="submit" className="primary-button" disabled={profileSaving}><Save size={17} />{profileSaving ? 'Đang lưu...' : 'Lưu hồ sơ'}</button>
        </form>
      </section>

      <section className="account-card">
        <div className="account-security-heading"><ShieldCheck size={22} /><div><h2>Bảo mật tài khoản</h2><p>Mật khẩu mới phải có từ 8 đến 72 ký tự và khác mật khẩu hiện tại.</p></div></div>
        <form className="account-form" onSubmit={handlePasswordSubmit}>
          <div className="account-form-grid">
            <label><span>Mật khẩu hiện tại <em>*</em></span><div className="account-password-input"><input type={visiblePasswords.current ? 'text' : 'password'} value={passwordForm.currentPassword} onChange={(event) => setPasswordForm((current) => ({ ...current, currentPassword: event.target.value }))} minLength={8} maxLength={72} autoComplete="current-password" required disabled={passwordSaving} /><button type="button" onClick={() => togglePassword('current')} aria-label={visiblePasswords.current ? 'Ẩn mật khẩu hiện tại' : 'Hiện mật khẩu hiện tại'}>{visiblePasswords.current ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></label>
            <label><span>Mật khẩu mới <em>*</em></span><div className="account-password-input"><input type={visiblePasswords.next ? 'text' : 'password'} value={passwordForm.newPassword} onChange={(event) => setPasswordForm((current) => ({ ...current, newPassword: event.target.value }))} minLength={8} maxLength={72} autoComplete="new-password" required disabled={passwordSaving} /><button type="button" onClick={() => togglePassword('next')} aria-label={visiblePasswords.next ? 'Ẩn mật khẩu mới' : 'Hiện mật khẩu mới'}>{visiblePasswords.next ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></label>
            <label><span>Xác nhận mật khẩu mới <em>*</em></span><div className="account-password-input"><input type={visiblePasswords.confirm ? 'text' : 'password'} value={passwordForm.confirmPassword} onChange={(event) => setPasswordForm((current) => ({ ...current, confirmPassword: event.target.value }))} minLength={8} maxLength={72} autoComplete="new-password" required disabled={passwordSaving} /><button type="button" onClick={() => togglePassword('confirm')} aria-label={visiblePasswords.confirm ? 'Ẩn mật khẩu xác nhận' : 'Hiện mật khẩu xác nhận'}>{visiblePasswords.confirm ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></label>
          </div>
          {passwordMessage.text && <div className={`account-feedback ${passwordMessage.type}`} role={passwordMessage.type === 'error' ? 'alert' : 'status'}>{passwordMessage.text}</div>}
          <button type="submit" className="primary-button" disabled={passwordSaving}><KeyRound size={17} />{passwordSaving ? 'Đang đổi...' : 'Đổi mật khẩu'}</button>
        </form>
      </section>
    </main>
  );
}
