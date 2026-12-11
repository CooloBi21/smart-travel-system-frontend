import { useEffect, useState } from 'react';
import useTravelStyles from '../../hooks/useTravelStyles';
import { LoaderCircle, Save } from 'lucide-react';
import { getCategoriesApi, getDestinationsApi } from '../../api/reference-data.api';
import { getPreferencesApi, updatePreferencesApi } from '../../api/recommendations.api';

const EMPTY_FORM = {
  preferredCategoryId: '',
  preferredDestinationId: '',
  budgetMin: 0,
  budgetMax: '',
  preferredDurationDays: '',
  travelStyle: '',
  travelWith: '',
};

const toBudgetValue = (value, fallback = '') => {
  if (value === null || value === undefined || value === '') return fallback;

  const number = Number(value);
  return Number.isFinite(number) && number >= 0
    ? String(Math.trunc(number))
    : fallback;
};

const formatBudget = (value) => {
  if (value === '') return '';
  return Number(value).toLocaleString('vi-VN');
};

const parseBudgetInput = (value) => {
  const normalized = value.replace(/[.\s]/g, '');
  return /^\d*$/.test(normalized) ? normalized : null;
};

const toForm = (value) => ({
  preferredCategoryId: value?.preferredCategoryId ?? '',
  preferredDestinationId: value?.preferredDestinationId ?? '',
  budgetMin: toBudgetValue(value?.budgetMin, '0'),
  budgetMax: toBudgetValue(value?.budgetMax),
  preferredDurationDays: value?.preferredDurationDays ?? '',
  travelStyle: value?.travelStyle ?? '',
  travelWith: value?.travelWith ?? '',
});

function BudgetField({ label, value, onChange, placeholder }) {
  const [focused, setFocused] = useState(false);

  const handleChange = (event) => {
    const parsed = parseBudgetInput(event.target.value);
    if (parsed !== null) onChange(parsed);
  };

  return (
    <label className="budget-field">
      <span>{label}</span>
      <span className="budget-input-wrap">
        <input
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={focused ? value : formatBudget(value)}
          onChange={handleChange}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={placeholder}
          aria-label={`${label} (VND)`}
        />
        <span className="budget-unit" aria-hidden="true">VND</span>
      </span>
    </label>
  );
}

const apiMessage = (error, fallback) => {
  const message = error?.response?.data?.message;
  return Array.isArray(message) ? message.join(', ') : message || fallback;
};

export default function TravelPreferencesForm({ onSaved }) {
  const { styles: travelStyles, loading: stylesLoading, error: stylesError } = useTravelStyles();
  const [originalTravelStyle, setOriginalTravelStyle] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);
  const [categories, setCategories] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    let active = true;
    Promise.all([getPreferencesApi(), getCategoriesApi(), getDestinationsApi()])
      .then(([preferences, categoryData, destinationData]) => {
        if (!active) return;
        setForm(toForm(preferences));
        setOriginalTravelStyle(preferences?.travelStyle || '');
        setCategories(Array.isArray(categoryData) ? categoryData : []);
        setDestinations(Array.isArray(destinationData) ? destinationData : []);
      })
      .catch((error) => {
        if (active) {
          setMessage({ type: 'error', text: apiMessage(error, 'Không thể tải sở thích du lịch.') });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  const submit = async (event) => {
    event.preventDefault();
    const payload = {
      preferredCategoryId: form.preferredCategoryId === '' ? null : Number(form.preferredCategoryId),
      preferredDestinationId: form.preferredDestinationId === '' ? null : Number(form.preferredDestinationId),
      budgetMin: Number(form.budgetMin || 0),
      budgetMax: form.budgetMax === '' ? null : Number(form.budgetMax),
      preferredDurationDays: form.preferredDurationDays === '' ? null : Number(form.preferredDurationDays),
      travelStyle: form.travelStyle || null,
      travelWith: form.travelWith || null,
    };

    if (payload.budgetMax !== null && payload.budgetMax < payload.budgetMin) {
      setMessage({ type: 'error', text: 'Ngân sách tối đa phải lớn hơn hoặc bằng ngân sách tối thiểu.' });
      return;
    }

    setSaving(true);
    setMessage({ type: '', text: '' });
    try {
      const saved = await updatePreferencesApi(payload);
      setForm(toForm(saved));
      setOriginalTravelStyle(saved?.travelStyle || '');
      setMessage({ type: 'success', text: 'Đã lưu sở thích và cập nhật dữ liệu xếp hạng.' });
      onSaved?.(saved);
    } catch (error) {
      setMessage({ type: 'error', text: apiMessage(error, 'Không thể lưu sở thích du lịch.') });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="preferences-loading"><LoaderCircle size={18} className="spin" /> Đang tải sở thích...</div>;
  }

  return (
    <form className="account-form travel-preferences-form" onSubmit={submit}>
      <div className="account-form-grid">
        <label>Điểm đến yêu thích<select value={form.preferredDestinationId} onChange={(event) => update('preferredDestinationId', event.target.value)}><option value="">Chưa chọn</option>{destinations.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label>
        <label>Danh mục tour<select value={form.preferredCategoryId} onChange={(event) => update('preferredCategoryId', event.target.value)}><option value="">Chưa chọn</option>{categories.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label>
        <BudgetField label="Ngân sách tối thiểu" value={form.budgetMin} onChange={(value) => update('budgetMin', value)} />
        <BudgetField label="Ngân sách tối đa" value={form.budgetMax} onChange={(value) => update('budgetMax', value)} placeholder="Không giới hạn" />
        <label>Số ngày mong muốn<input type="number" min="1" max="365" value={form.preferredDurationDays} onChange={(event) => update('preferredDurationDays', event.target.value)} /></label>
        <label>Phong cách<select value={form.travelStyle} disabled={stylesLoading || Boolean(stylesError)} onChange={(event) => update('travelStyle', event.target.value)}><option value="">Chưa chọn</option>{travelStyles.filter((style) => style.isActive || style.code === originalTravelStyle).map((style) => <option key={style.code} value={style.code}>{style.name}{style.isActive ? '' : ' (ngừng hoạt động, hiện tại)'}</option>)}</select>{stylesError && <small role="alert">{stylesError}</small>}</label>
        <label>Đi cùng ai<select value={form.travelWith} onChange={(event) => update('travelWith', event.target.value)}><option value="">Chưa chọn</option><option value="SOLO">Một mình</option><option value="COUPLE">Cặp đôi</option><option value="FAMILY">Gia đình</option><option value="FRIENDS">Bạn bè</option><option value="GROUP">Theo nhóm</option></select><small>Được lưu trong hồ sơ; chưa tham gia xếp hạng vì tour chưa có thuộc tính nhóm khách.</small></label>
      </div>
      {message.text && <div className={`account-feedback ${message.type}`} role={message.type === 'error' ? 'alert' : 'status'}>{message.text}</div>}
      <button type="submit" className="primary-button" disabled={saving}><Save size={17} />{saving ? 'Đang lưu...' : 'Lưu sở thích'}</button>
    </form>
  );
}
