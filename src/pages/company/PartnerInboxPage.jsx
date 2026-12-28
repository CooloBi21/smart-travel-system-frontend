import { useEffect,useState } from 'react';
import { getMyPartnerContacts,partnerError } from '../../api/partners.api';
import '../platform/partners.css';
export default function PartnerInboxPage(){
 const [rows,setRows]=useState([]),[error,setError]=useState(''),[loading,setLoading]=useState(true);
 useEffect(()=>{getMyPartnerContacts().then(setRows).catch(e=>setError(partnerError(e))).finally(()=>setLoading(false));},[]);
 return <section className="partner-page"><header><div><h1>Liên hệ từ Platform</h1><p>Thông tin, nhắc nhở và cảnh báo dành riêng cho doanh nghiệp này.</p></div></header>
 {error&&<div role="alert" className="partner-error">{error}</div>}<div className="partner-card">{rows.map(m=><article key={m.id}><strong>{m.subject}</strong><small>{m.category} · {new Date(m.created_at).toLocaleString('vi-VN')}</small><p>{m.message}</p></article>)}{!rows.length&&<p>{loading?'Đang tải…':'Chưa có liên hệ.'}</p>}</div></section>;
}
