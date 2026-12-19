import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import PageContainer from '../../components/layout/PageContainer';
import { createDestination, deleteDestination, listAdminDestinations, updateDestination } from '../../api/destinations';
import './platform-pages.css';

const empty = { name: '', slug: '', description: '', locationName: '', latitude: '', longitude: '', status: 'ACTIVE' };

export default function DestinationsPage() {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState(null);
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try { setItems((await listAdminDestinations()).data); setError(''); }
    catch (err) { setError(err.response?.data?.message || 'Không tải được điểm đến.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { const timer = setTimeout(load, 0); return () => clearTimeout(timer); }, [load]);

  const save = async (event) => {
    event.preventDefault();
    if (!form.latitude.trim() || !form.longitude.trim()) { setError('Vui lòng nhập tọa độ.'); return; }
    const latitude = Number(form.latitude), longitude = Number(form.longitude);
    if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
      setError('Vĩ độ phải từ -90 đến 90 và kinh độ từ -180 đến 180.'); return;
    }
    if ([form.latitude, form.longitude].some((value) => (value.split('.')[1] || '').length > 6)) { setError('Tọa độ tối đa 6 chữ số thập phân.'); return; }
    setSaving(true); setError(''); setSuccess('');
    try {
      const body = { ...form, latitude, longitude };
      if (editing) await updateDestination(editing, body); else await createDestination(body);
      setForm(null); setEditing(null); await load(); setSuccess(editing ? 'Đã cập nhật điểm đến.' : 'Đã tạo điểm đến.');
    } catch (err) { const message = err.response?.data?.message; setError(Array.isArray(message) ? message.join(', ') : message || 'Không thể lưu điểm đến.'); }
    finally { setSaving(false); }
  };
  const remove = async (item) => {
    if (!window.confirm(`Xóa điểm đến ${item.name}?`)) return;
    setSaving(true); setError(''); setSuccess('');
    try { await deleteDestination(item.id); await load(); setSuccess('Đã xóa điểm đến.'); }
    catch (err) { setError(err.response?.data?.message || 'Không thể xóa điểm đến.'); }
    finally { setSaving(false); }
  };
  const filtered = items.filter((item) => `${item.name} ${item.slug} ${item.locationName}`.toLowerCase().includes(search.toLowerCase()));
  return <PageContainer>
    <section className="platform-page-header platform-categories-header"><div><h1>Quản lý điểm đến</h1></div><button className="platform-primary-button" type="button" onClick={() => { setEditing(null); setForm({ ...empty }); setError(''); setSuccess(''); }}><Plus size={16} /> Thêm điểm đến</button></section>
    {error && <div className="platform-error platform-categories-feedback" role="alert">{String(error)}</div>}
    {success && <div className="platform-category-success" role="status">{success}</div>}
    {form && <form onSubmit={save} className="platform-form platform-placeholder-card platform-destination-form">
      <h2>{editing ? 'Chỉnh sửa điểm đến' : 'Thêm điểm đến'}</h2>
      <label><span>Tên điểm đến</span><input className="platform-input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
      <label><span>Slug</span><input className="platform-input" required value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} /></label>
      <label className="platform-destination-location"><span>Địa danh / địa phương</span><input className="platform-input" required value={form.locationName} onChange={(e) => setForm({ ...form, locationName: e.target.value })} /></label>
      <label><span>Vĩ độ</span><input className="platform-input" type="number" step="0.000001" required value={form.latitude} onChange={(e) => setForm({ ...form, latitude: e.target.value })} /></label>
      <label><span>Kinh độ</span><input className="platform-input" type="number" step="0.000001" required value={form.longitude} onChange={(e) => setForm({ ...form, longitude: e.target.value })} /></label>
      <label className="platform-destination-description"><span>Mô tả</span><textarea className="platform-input" rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
      <label><span>Trạng thái</span><select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}><option value="ACTIVE">Hoạt động</option><option value="INACTIVE">Ngừng hoạt động</option><option value="ARCHIVED">Lưu trữ</option></select></label>
      <div className="platform-modal-actions"><button className="platform-secondary-button" type="button" onClick={() => setForm(null)}>Hủy</button> <button className="platform-primary-button" disabled={saving} type="submit">Lưu</button></div>
    </form>}
    <section className="platform-placeholder-card platform-categories-card"><div className="platform-category-toolbar"><label className="platform-category-search"><Search size={18} /><input type="search" aria-label="Tìm điểm đến" placeholder="Tìm điểm đến" value={search} onChange={(e) => setSearch(e.target.value)} /></label></div>
      <p className="platform-category-result-count" aria-live="polite">Hiển thị {filtered.length} / {items.length} điểm đến</p>
      {loading ? <div className="platform-category-state" role="status">Đang tải...</div> : filtered.length === 0 ? <div className="platform-category-state">Không có điểm đến.</div> : <div className="platform-table-wrapper"><table className="platform-table platform-category-table"><thead><tr><th>Điểm đến</th><th>Địa danh</th><th>Tọa độ</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>{filtered.map((item) => <tr key={item.id}><td data-label="Điểm đến"><strong className="platform-category-name">{item.name}</strong><br />#{item.id} · {item.slug}</td><td data-label="Địa danh">{item.locationName}</td><td data-label="Tọa độ">{item.latitude}, {item.longitude}</td><td data-label="Trạng thái"><span className={`platform-status-badge ${item.status === 'ACTIVE' ? 'active' : 'inactive'}`}>{item.status === 'ACTIVE' ? 'Hoạt động' : item.status === 'INACTIVE' ? 'Ngừng hoạt động' : 'Lưu trữ'}</span></td><td data-label="Thao tác"><div className="platform-table-actions"><button className="platform-action-button" type="button" title="Chỉnh sửa" aria-label={`Chỉnh sửa ${item.name}`} onClick={() => { setEditing(item.id); setForm({ name: item.name, slug: item.slug, description: item.description || '', locationName: item.locationName, latitude: String(item.latitude), longitude: String(item.longitude), status: item.status }); }}><Pencil size={16} /> Sửa</button> <button className="platform-action-button" type="button" disabled={saving} title="Xóa" aria-label={`Xóa ${item.name}`} onClick={() => remove(item)}><Trash2 size={16} /> Xóa</button></div></td></tr>)}</tbody></table></div>}
    </section>
  </PageContainer>;
}
