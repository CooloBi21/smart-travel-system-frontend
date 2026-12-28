import { useEffect,useState } from 'react';
import { getCompaniesApi } from '../../api/company.api';
import { getPartnerContacts,sendPartnerContact,partnerError } from '../../api/partners.api';
import './partners.css';
const initial={category:'CONTACT',subject:'',message:''};
export default function PartnerContactPage(){
 const [companies,setCompanies]=useState([]),[id,setId]=useState(''),[form,setForm]=useState(initial),[history,setHistory]=useState([]),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 useEffect(()=>{getCompaniesApi().then(data=>setCompanies(Array.isArray(data)?data:data?.companies||data?.data||[])).catch(e=>setError(partnerError(e)));},[]);
 const select=async value=>{setId(value);setHistory([]);setError('');setNotice('');if(value){setBusy(true);try{setHistory(await getPartnerContacts(value));}catch(e){setError(partnerError(e));}finally{setBusy(false);}}};
 const submit=async e=>{e.preventDefault();if(!window.confirm('Xếp hàng gửi email đến tài khoản đại diện doanh nghiệp?'))return;setBusy(true);setError('');try{await sendPartnerContact(id,form);setForm(initial);setNotice('Đã lưu liên hệ và xếp hàng email.');setHistory(await getPartnerContacts(id));}catch(e){setError(partnerError(e));}finally{setBusy(false);}};
 return <section className="partner-page"><header><div><h1>Liên hệ & phản hồi đối tác</h1><p>Gửi thông báo, nhắc nhở hoặc cảnh báo đến email tài khoản đại diện.</p></div></header>
 {error&&<p role="alert" className="partner-error">{error}</p>}{notice&&<p role="status" className="partner-success">{notice}</p>}
 <label>Doanh nghiệp<select disabled={busy} value={id} onChange={e=>select(e.target.value)}><option value="">Chọn doanh nghiệp</option>{companies.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
 {id&&<div className="partner-grid"><form className="partner-card" onSubmit={submit}><h2>Soạn phản hồi</h2><label>Loại<select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}><option value="CONTACT">Liên hệ</option><option value="REMINDER">Nhắc nhở</option><option value="WARNING">Cảnh báo</option></select></label>
 <label>Tiêu đề<input required maxLength={150} value={form.subject} onChange={e=>setForm({...form,subject:e.target.value})}/></label><label>Nội dung<textarea required maxLength={3000} rows={7} value={form.message} onChange={e=>setForm({...form,message:e.target.value})}/></label><button className="partner-primary" disabled={busy}>Gửi phản hồi</button></form>
 <div className="partner-card"><h2>Lịch sử trao đổi</h2>{history.map(m=><article key={m.id}><strong>{m.subject}</strong><small>{m.category} · {new Date(m.created_at).toLocaleString('vi-VN')}</small><p>{m.message}</p></article>)}{!history.length&&<p>Chưa có liên hệ.</p>}</div></div>}</section>;
}
