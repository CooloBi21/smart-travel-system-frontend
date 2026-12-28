import { useCallback,useEffect,useState } from 'react';
import { listPartnerApplications,getApplicationEvents,decidePartner,resendPartner,partnerError } from '../../api/partners.api';
import './partners.css';
const labels={PENDING:'Chờ duyệt',APPROVED:'Đã duyệt, chờ kích hoạt',ACTIVATED:'Đã kích hoạt',NEED_INFO:'Cần bổ sung',REJECTED:'Từ chối'};
export default function PartnerApplicationsPage(){
 const [status,setStatus]=useState('PENDING'),[rows,setRows]=useState([]),[next,setNext]=useState(null),[selected,setSelected]=useState(null),[events,setEvents]=useState([]),[note,setNote]=useState(''),[busy,setBusy]=useState(true),[error,setError]=useState(''),[message,setMessage]=useState('');
 const load=useCallback(async(before)=>{setBusy(true);setError('');try{const r=await listPartnerApplications(status,before);setRows(old=>before?[...old,...r.rows]:r.rows);setNext(r.nextBefore);}catch(e){setError(partnerError(e));}finally{setBusy(false);}},[status]);
 useEffect(() => {
  let cancelled = false;

  listPartnerApplications(status)
    .then(result => {
      if (cancelled) return;
      setRows(result.rows);
      setNext(result.nextBefore);
    })
    .catch(err => {
      if (!cancelled) setError(partnerError(err));
    })
    .finally(() => {
      if (!cancelled) setBusy(false);
    });

  return () => {
    cancelled = true;
  };
}, [status]);
 const open=async row=>{setBusy(true);setSelected(row);setNote('');setEvents([]);setError('');try{setEvents(await getApplicationEvents(row.id));}catch(e){setError(partnerError(e));}finally{setBusy(false);}};
 const act=async action=>{if(action!=='APPROVED'&&action!=='RESEND'&&!note.trim()){setError('Cần nhập lý do.');return;}if(!window.confirm('Xác nhận thao tác và đưa email vào hàng đợi?'))return;setBusy(true);setError('');try{if(action==='RESEND')await resendPartner(selected.id);else await decidePartner(selected.id,{status:action,note});setMessage('Đã cập nhật hồ sơ và xếp hàng gửi email. Xem trạng thái tại Quản lý email.');setSelected(null);await load();}catch(e){setError(partnerError(e));}finally{setBusy(false);}};
 return <section className="partner-page"><header><div><h1>Xét duyệt đối tác</h1><p>Tiếp nhận hồ sơ và cấp quyền kinh doanh sau khi xác minh doanh nghiệp.</p></div><button onClick={()=>load()} disabled={busy}>Tải lại</button></header>
 {error&&<p className="partner-error" role="alert">{error}</p>}{message&&<p role="status" className="partner-success">{message}</p>}
 <label>Trạng thái <select disabled={busy} value={status} onChange={e=>{setBusy(true);setError('');setStatus(e.target.value);setSelected(null);}}><option value="">Tất cả</option>{Object.entries(labels).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
 <div className="partner-grid"><div className="partner-card"><table><thead><tr><th>Doanh nghiệp</th><th>Trạng thái</th><th></th></tr></thead><tbody>{rows.map(row=><tr key={row.id}><td><strong>{row.company_name}</strong><small>#{row.id} · {row.tax_code}</small></td><td>{labels[row.status]}</td><td><button disabled={busy} onClick={()=>open(row)}>Chi tiết</button></td></tr>)}</tbody></table>
 {!rows.length&&<p>{busy?'Đang tải…':'Không có hồ sơ.'}</p>}{next&&<button disabled={busy} onClick={()=>load(next)}>Xem thêm</button>}</div>
 {selected&&<aside className="partner-card"><h2>{selected.company_name}</h2><dl>{[['Mã số thuế',selected.tax_code],['Đại diện',selected.representative],['Email',selected.email],['Điện thoại',selected.phone],['Địa chỉ',selected.address],['Giới thiệu',selected.description],['Trạng thái',labels[selected.status]]].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v||'—'}</dd></div>)}</dl>
 {selected.status==='PENDING'&&<><label>Ghi chú / lý do<textarea rows={4} maxLength={2000} value={note} onChange={e=>setNote(e.target.value)}/></label><div className="partner-actions"><button className="partner-primary" disabled={busy} onClick={()=>act('APPROVED')}>Chấp thuận</button><button disabled={busy} onClick={()=>act('NEED_INFO')}>Cần bổ sung</button><button className="partner-danger" disabled={busy} onClick={()=>act('REJECTED')}>Từ chối</button></div></>}
 {selected.status==='APPROVED'&&<button disabled={busy} onClick={()=>act('RESEND')}>Cấp lại liên kết kích hoạt</button>}
 <h3>Lịch sử xét duyệt</h3>{events.map(x=><p key={x.id}><strong>{labels[x.action]||x.action}</strong> · {new Date(x.created_at).toLocaleString('vi-VN')}<br/>{x.note}</p>)}</aside>}</div></section>;
}
