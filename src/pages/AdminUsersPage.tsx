import { useEffect,useState } from "react";
import { Search,RefreshCw,ShieldAlert,KeyRound,Check,X } from "lucide-react";
import MainLayout from "../components/layout/MainLayout";
import Badge from "../components/ui/Badge";
import { adminService } from "../services/admin";
type UserRow={id:string;full_name:string;email:string;phone:string|null;role:string;status:string;created_at:string};
export default function AdminUsersPage(){
 const [items,setItems]=useState<UserRow[]>([]);const [q,setQ]=useState("");const [loading,setLoading]=useState(true);const [error,setError]=useState("");const [success,setSuccess]=useState("");const [busy,setBusy]=useState("");const [resetUserId,setResetUserId]=useState("");const [newPassword,setNewPassword]=useState("");
 async function load(){setLoading(true);setError("");try{setItems((await adminService.users(q)).items)}catch(err){setError(err instanceof Error?err.message:"Unable to load users.")}finally{setLoading(false)}}
 useEffect(()=>{void load()},[]);
 async function suspend(user:UserRow){if(user.status==="suspended"||user.role==="admin")return;if(!window.confirm(`Suspend ${user.full_name}'s account?`))return;setBusy(user.id);setError("");setSuccess("");try{await adminService.setUserStatus(user.id,"suspended");await load()}catch(err){setError(err instanceof Error?err.message:"Unable to update account.")}finally{setBusy("")}}
 async function resetPassword(user:UserRow){
  if(newPassword.length<10||newPassword.length>128){setError("Use a password between 10 and 128 characters.");return;}
  setBusy(user.id);setError("");setSuccess("");
  try{await adminService.resetUserPassword(user.id,newPassword);setSuccess(`Password updated for ${user.full_name}. All existing sessions were revoked.`);setResetUserId("");setNewPassword("")}
  catch(err){setError(err instanceof Error?err.message:"Unable to reset password.")}
  finally{setBusy("")}
 }
 return <MainLayout><section className="admin-dashboard"><span className="eyebrow">ACCOUNT MANAGEMENT</span><h1>Marketplace users.</h1><div className="admin-user-search"><Search size={16}/><input value={q} onChange={e=>setQ(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")void load()}} placeholder="Search name or email"/></div>{error&&<div className="auth-error" role="alert">{error}</div>}{success&&<div className="auth-success" role="status">{success}</div>}{loading?<div className="catalog-state">Loading users…</div>:<div className="admin-user-list">{items.map(user=><article key={user.id}><div><b>{user.full_name}</b><small>{user.email} · {user.phone||"No phone"}</small><span>{user.role} · Joined {new Date(user.created_at).toLocaleDateString()}</span></div><div className="admin-user-actions"><Badge tone={user.status==="active"?"success":"neutral"}>{user.status}</Badge>{user.role!=="admin"&&<><button disabled={busy===user.id} onClick={()=>{setError("");setSuccess("");setResetUserId(resetUserId===user.id?"":user.id);setNewPassword("")}}><KeyRound size={14}/> Reset password</button>{user.status!=="suspended"&&<button disabled={busy===user.id} onClick={()=>void suspend(user)}><ShieldAlert size={14}/> Suspend</button>}</>}</div>{resetUserId===user.id&&<div className="admin-user-reset"><input type="password" autoComplete="new-password" value={newPassword} onChange={e=>setNewPassword(e.target.value)} placeholder="New password (10–128 characters)" aria-label={`New password for ${user.full_name}`}/><button disabled={busy===user.id||newPassword.length<10||newPassword.length>128} onClick={()=>void resetPassword(user)}><Check size={14}/> Save password</button><button disabled={busy===user.id} onClick={()=>{setResetUserId("");setNewPassword("")}}><X size={14}/> Cancel</button></div>}</article>)}</div>}<button className="admin-refresh" onClick={()=>void load()}><RefreshCw size={14}/> Refresh</button></section></MainLayout>;
}
