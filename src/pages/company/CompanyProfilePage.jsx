import { useCallback, useEffect, useState } from 'react';
import { Building2, CheckCircle2, Image, RotateCcw, Save } from 'lucide-react';

import PageContainer from '../../components/layout/PageContainer';
import { getMyCompanyApi, updateMyCompanyApi } from '../../api/company.api';
import './company-pages.css';

const STATUS_LABELS = {
  PENDING: 'Đang chờ duyệt',
  ACTIVE: 'Đang hoạt động',
  SUSPENDED: 'Tạm ngưng',
  ARCHIVED: 'Đã lưu trữ',
};

const toForm = (company) => ({
  name: company?.name || '',
  description: company?.description || '',
  logoUrl: company?.logoUrl || '',
  contactEmail: company?.contactEmail || '',
  contactPhone: company?.contactPhone || '',
});

export default function CompanyProfilePage() {
  const [company, setCompany] = useState(null);
  const [form, setForm] = useState(toForm(null));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [logoFailed, setLogoFailed] = useState(false);

  const loadCompanyProfile = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await getMyCompanyApi();
      const loadedCompany = response?.company || response || null;
      setCompany(loadedCompany);
      setForm(toForm(loadedCompany));
      setLogoFailed(false);
    } catch (requestError) {
      setError(
        requestError?.response?.data?.message ||
          'Không thể tải thông tin công ty.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadCompanyProfile();
  }, [loadCompanyProfile]);

  const handleChange = ({ target: { name, value } }) => {
    if (name === 'logoUrl') setLogoFailed(false);
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const updated = await updateMyCompanyApi(form);
      setCompany(updated);
      setForm(toForm(updated));
      setSuccess('Đã cập nhật thông tin công ty.');
    } catch (requestError) {
      setError(
        requestError?.response?.data?.message ||
          'Không thể cập nhật thông tin công ty.',
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <PageContainer><section className="section company-page-section"><div className="company-tour-form-loading">Đang tải thông tin công ty...</div></section></PageContainer>;
  }

  const canEdit = company?.status === 'ACTIVE';

  return (
    <PageContainer>
      <section className="section company-page-section">
        <div className="company-page-header">
          <div><span className="section-eyebrow">HỒ SƠ DOANH NGHIỆP</span><h1>Thông tin công ty</h1><p>Thông tin liên hệ và trạng thái doanh nghiệp của bạn.</p></div>
        </div>
        {error && <div className="company-page-alert error" role="alert"><span>{error}</span>{!company && <button type="button" className="company-secondary-button" onClick={loadCompanyProfile}><RotateCcw size={15} />Thử lại</button>}</div>}
        {success && <div className="company-page-alert success" role="status">{success}</div>}

        {company && <div className="company-profile-grid">
          <article className="company-profile-card">
            <div className="company-profile-identity">
              <div className="company-profile-logo">
                {form.logoUrl && !logoFailed ? <img src={form.logoUrl} alt={`Logo ${company.name}`} onError={() => setLogoFailed(true)} /> : <Image size={28} />}
              </div>
              <div><span className="section-eyebrow">COMPANY</span><h2>{company.name}</h2><p>@{company.slug || 'company'}</p></div>
            </div>
            <div className="company-profile-fields">
              <div><span>Đường dẫn</span><strong>{company.slug || '—'}</strong></div>
              <div><span>Trạng thái</span><strong className="company-profile-status">{company.status === 'ACTIVE' && <CheckCircle2 size={16} />}{STATUS_LABELS[company.status] || company.status || '—'}</strong></div>
            </div>
          </article>
        </div>}

        {company && !canEdit && <div className="company-page-alert">Chỉ công ty đang hoạt động mới có thể cập nhật hồ sơ.</div>}
        {company && <form className="company-tour-form" onSubmit={handleSubmit} aria-busy={saving}>
          <article className="company-tour-form-card company-profile-form-card">
            <div className="company-tour-form-card-header"><div className="company-tour-form-card-icon"><Building2 size={20} /></div><div><h2>Thông tin hồ sơ</h2><p>Slug và trạng thái do hệ thống quản lý.</p></div></div>
            <div className="company-tour-form-grid">
              <div className="company-form-field full"><label htmlFor="company-name">Tên công ty</label><input id="company-name" name="name" value={form.name} onChange={handleChange} minLength={2} maxLength={255} required disabled={!canEdit || saving} /></div>
              <div className="company-form-field"><label htmlFor="company-email">Email liên hệ</label><input id="company-email" name="contactEmail" type="email" value={form.contactEmail} onChange={handleChange} maxLength={255} disabled={!canEdit || saving} /></div>
              <div className="company-form-field"><label htmlFor="company-phone">Số điện thoại</label><input id="company-phone" name="contactPhone" value={form.contactPhone} onChange={handleChange} maxLength={30} disabled={!canEdit || saving} /></div>
              <div className="company-form-field full"><label htmlFor="company-logo">URL logo</label><input id="company-logo" name="logoUrl" type="url" value={form.logoUrl} onChange={handleChange} maxLength={2048} disabled={!canEdit || saving} /></div>
              <div className="company-form-field full"><label htmlFor="company-description">Mô tả</label><textarea id="company-description" name="description" value={form.description} onChange={handleChange} maxLength={5000} rows={5} disabled={!canEdit || saving} /></div>
            </div>
            {canEdit && <div className="company-tour-form-footer"><button type="submit" className="company-primary-button" disabled={saving}><Save size={16} />{saving ? 'Đang lưu...' : 'Lưu thay đổi'}</button></div>}
          </article>
        </form>}
      </section>
    </PageContainer>
  );
}
