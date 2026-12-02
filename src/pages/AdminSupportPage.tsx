import { useEffect,useState } from "react";
import MainLayout from "../components/layout/MainLayout";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import { supportService,type SupportTicket } from "../services/support";
import {useLanguage} from "../contexts/LanguageContext";
export default function AdminSupportPage(){const {t}=useLanguage();
 const [items,setItems]=useState<SupportTicket[]>([]);const [status,setStatus]=useState("open");const [loading,setLoading]=useState(true);const [error,setError]=useState("");const [busy,setBusy]=useState("");
 async function load(){setLoading(true);setError("");try{setItems((await supportService.adminList(status)).items)}catch(err){setError(err instanceof Error?err.message:t(t("Unable to load support requests.")))}finally{setLoading(false)}}
 useEffect(()=>{void load()},[status]);
 async function update(item:SupportTicket,status:"in_progress"|"resolved"|"closed"){setBusy(item.id);setError("");try{await supportService.update(item.id,status,item.admin_note||"");await load()}catch(err){setError(err instanceof Error?err.message:t(t("Unable to update support request.")))}finally{setBusy("")}}
 return <MainLayout><section className="admin-dashboard"><span className="eyebrow">{t("CUSTOMER CARE")}</span><h1>{t("Support inbox.")}</h1><p>{t("Review customer requests and update their status.")}</p><div className="ph-field admin-support-filter"><label htmlFor="ticket-status">{t("Ticket status")}</label><select id="ticket-status" className="ph-input" value={status} onChange={e=>setStatus(e.target.value)}><option value="open">{t("Open")}</option><option value="in_progress">{t("In progress")}</option><option value="resolved">{t("Resolved")}</option><option value="closed">{t("Closed")}</option></select></div>{error&&<div className="auth-error">{error}</div>}{loading?<div className="catalog-state">{t("Loading tickets…")}</div>:items.length===0?<div className="catalog-state">{t("No open support requests.")}</div>:<div className="admin-ticket-list">{items.map(item=><article key={item.id}><div><Badge tone="orange">{t(item.status)}</Badge><h3>{item.ticket_number} · {item.subject}</h3><small>{item.full_name} · {item.email} · {item.category}</small><p>{item.message}</p></div><div className="admin-ticket-actions"><Button variant="secondary" disabled={busy===item.id} onClick={()=>void update(item,"in_progress")}>{t("In progress")}</Button><Button disabled={busy===item.id} onClick={()=>void update(item,"resolved")}>{t("Resolve")}</Button></div></article>)}</div>}</section></MainLayout>;
}
