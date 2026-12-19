import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import PageContainer from '../../components/layout/PageContainer';
import { createTravelStyle, deleteTravelStyle, getAdminTravelStyles, updateTravelStyle } from '../../api/travel-styles';
import { invalidateTravelStyles } from '../../hooks/useTravelStyles';
import './platform-pages.css';

const empty = { code: '', name: '', description: '', isActive: true };
const errorText = (error) => {
  const status = error.response?.status;
  if (status === 401) return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
  if (status === 403) return 'Bạn không có quyền quản lý phong cách du lịch.';
  const message = error.response?.data?.message;
  if (message) return Array.isArray(message) ? message.join(', ') : message;
  return ({ 400: 'Dữ liệu không hợp lệ.', 404: 'Không tìm thấy phong cách.', 409: 'Phong cách bị trùng hoặc đang được sử dụng.' })[status] || 'Không thể xử lý yêu cầu.';
};

export default function TravelStylesPage() {
  const [items, setItems] = useState([]), [search, setSearch] = useState('');
  const [form, setForm] = useState(null), [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(true), [saving, setSaving] = useState(false);
  const [error, setError] = useState(''), [success, setSuccess] = useState('');
  const load = useCallback(async () => {
    setLoading(true);
    try { setItems(await getAdminTravelStyles()); setError(''); return true; }
    catch (err) { setItems([]); setError(errorText(err)); return false; }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { const timer = setTimeout(load, 0); return () => clearTimeout(timer); }, [load]);
  const save = async (event) => {
    event.preventDefault(); setSaving(true); setError(''); setSuccess('');
    try {
      const body = { name: form.name.trim(), description: form.description.trim(), isActive: form.isActive };
      if (editing) await updateTravelStyle(editing, body); else await createTravelStyle({ ...body, code: form.code.trim() });
      setForm(null); setEditing(null); invalidateTravelStyles(); if (await load()) setSuccess('Đã lưu phong cách du lịch.');
    } catch (err) { setError(errorText(err)); } finally { setSaving(false); }
  };
  const remove = async (item) => {
    if (!window.confirm(`Xóa phong cách ${item.name}?`)) return;
    setSaving(true); setError(''); setSuccess('');
    try { await deleteTravelStyle(item.code); invalidateTravelStyles(); if (await load()) setSuccess('Đã xóa phong cách du lịch.'); }
    catch (err) { setError(errorText(err)); } finally { setSaving(false); }
  };
  const filtered = items.filter((item) => `${item.code} ${item.name} ${item.description || ''}`.toLocaleLowerCase('vi').includes(search.toLocaleLowerCase('vi')));
  return <PageContainer>
    <section className="platform-page-header platform-categories-header"><h1>Phong cách du lịch</h1><button className="platform-primary-button" type="button" onClick={() => { setEditing(null); setForm({ ...empty }); setError(''); setSuccess(''); }}><Plus size={18} /> Thêm phong cách</button></section>
    {error && <div className="platform-error" role="alert">{error}</div>}{success && <div className="platform-category-success" role="status">{success}</div>}
    {form && <form className="platform-form platform-placeholder-card platform-travel-style-form" onSubmit={save}>
      <h2>{editing ? 'Chỉnh sửa phong cách' : 'Thêm phong cách'}</h2>
      <label><span>Mã phong cách</span><input value={form.code} disabled={Boolean(editing)} required maxLength={30} pattern="[A-Z][A-Z0-9_]*" onChange={(e) => setForm({ ...form, code: e.target.value })} /></label>
      <label><span>Tên phong cách</span><input value={form.name} required maxLength={120} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
      <label><span>Mô tả</span><textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
      <label><span>Trạng thái</span><select value={String(form.isActive)} onChange={(e) => setForm({ ...form, isActive: e.target.value === 'true' })}><option value="true">Hoạt động</option><option value="false">Ngừng hoạt động</option></select></label>
      <div className="platform-modal-actions"><button className="platform-secondary-button" type="button" onClick={() => setForm(null)} disabled={saving}>Hủy</button><button className="platform-primary-button" type="submit" disabled={saving}>Lưu</button></div>
    </form>}
    <section className="platform-placeholder-card platform-categories-card"><div className="platform-category-toolbar"><label className="platform-category-search"><Search size={18} /><input type="search" aria-label="Tìm phong cách" placeholder="Tìm phong cách" value={search} onChange={(e) => setSearch(e.target.value)} /></label></div>
      <p className="platform-category-result-count" aria-live="polite">Hiển thị {filtered.length} / {items.length} phong cách</p>
      {loading ? <div className="platform-category-state" role="status">Đang tải...</div> : error && items.length === 0 ? <button type="button" onClick={load}>Thử lại</button> : filtered.length === 0 ? <div className="platform-category-state">Không có phong cách phù hợp.</div> : <div className="platform-table-wrapper"><table className="platform-table platform-category-table"><thead><tr><th>Mã</th><th>Tên</th><th>Mô tả</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>{filtered.map((item) => <tr key={item.code}><td data-label="Mã">{item.code}</td><td data-label="Tên">{item.name}</td><td data-label="Mô tả">{item.description || '—'}</td><td data-label="Trạng thái"><span className={`platform-status-badge ${item.isActive ? 'active' : 'inactive'}`}>{item.isActive ? 'Hoạt động' : 'Ngừng hoạt động'}</span></td><td data-label="Thao tác"><div className="platform-table-actions"><button className="platform-action-button" type="button" onClick={() => { setEditing(item.code); setForm({ code: item.code, name: item.name, description: item.description || '', isActive: item.isActive }); setError(''); setSuccess(''); }}><Pencil size={16} /> Sửa</button><button className="platform-action-button" type="button" disabled={saving} onClick={() => remove(item)}><Trash2 size={16} /> Xóa</button></div></td></tr>)}</tbody></table></div>}
    </section>
  </PageContainer>;
}
