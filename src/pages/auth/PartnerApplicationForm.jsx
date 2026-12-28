import { useState } from 'react';
import {
  submitPartner,
  partnerError,
} from '../../api/partners.api';

const initial = {
  companyName: '',
  taxCode: '',
  representative: '',
  phone: '',
  address: '',
  description: '',
};

const fields = [
  ['companyName', 'Tên doanh nghiệp', 255],
  ['taxCode', 'Mã số thuế doanh nghiệp', 32],
  ['representative', 'Người đại diện', 150],
  ['phone', 'Số điện thoại', 30],
  ['address', 'Địa chỉ doanh nghiệp', 500],
];

export default function PartnerApplicationForm({
  email,
  onSubmitted,
  application,
}) {
  const [form, setForm] = useState(() => ({
    ...initial,
    companyName: application?.company_name || '',
    taxCode: application?.tax_code || '',
    representative: application?.representative || '',
    phone: application?.phone || '',
    address: application?.address || '',
    description: application?.description || '',
  }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event) => {
    event.preventDefault();

    setBusy(true);
    setError('');

    try {
      const receipt = await submitPartner(form);

      onSubmitted({
        ...receipt,
        company_name: form.companyName,
      });

      setForm(initial);
    } catch (error) {
      setError(partnerError(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="auth-form" onSubmit={submit}>
      {error && (
        <div
          className="auth-message error"
          role="alert"
        >
          {error}
        </div>
      )}

      <label>
        Email nhận kết quả

        <input
          type="email"
          value={email || ''}
          readOnly
        />
      </label>

      {fields.map(([name, label, max]) => (
        <label key={name}>
          <span>
            {label} <em>*</em>
          </span>

          <input
            name={name}
            value={form[name]}
            maxLength={max}
            required
            type={name === 'phone' ? 'tel' : 'text'}
            pattern={
              name === 'taxCode'
                ? '[0-9]{10}(-[0-9]{3})?'
                : undefined
            }
            onChange={(event) =>
              setForm({
                ...form,
                [name]: event.target.value,
              })
            }
          />
        </label>
      ))}

      <label>
        Giới thiệu doanh nghiệp

        <textarea
          rows={3}
          maxLength={2000}
          value={form.description}
          onChange={(event) =>
            setForm({
              ...form,
              description: event.target.value,
            })
          }
        />
      </label>

      <label className="partner-consent">
        <input type="checkbox" required />

        Tôi xác nhận thông tin hồ sơ chính xác
        và đồng ý được liên hệ qua email.
      </label>

      <button
        type="submit"
        className="primary-button auth-submit"
        disabled={busy}
      >
        {busy
          ? 'Đang gửi…'
          : application
            ? 'Gửi lại hồ sơ xét duyệt'
            : 'Gửi hồ sơ xét duyệt'}
      </button>
    </form>
  );
}