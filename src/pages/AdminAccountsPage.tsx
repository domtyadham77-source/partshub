import {useEffect,useState,type FormEvent} from "react";
import {ShieldCheck,UserPlus,Save,RefreshCw} from "lucide-react";
import MainLayout from "../components/layout/MainLayout";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";
import {useAuth} from "../contexts/AuthContext";
import {administratorService,type AdminAccount,type AdminPermission} from "../services/admin";

const labels:Record<AdminPermission,string>={
 "dashboard.view":"View dashboard",
 "users.view":"View customers and merchants",
 "users.manage":"Manage customer accounts",
 "orders.view":"View orders",
 "reports.view":"View reports",
 "notifications.view":"View notifications",
 "notifications.send":"Send notifications",
 "support.view":"View support tickets",
 "support.manage":"Manage support tickets",
 "products.view":"View product listings",
 "products.manage":"Approve or archive products",
 "merchants.view":"View merchant applications",
 "merchants.manage":"Approve or manage merchants",
 "catalog.view":"View vehicle catalogue and categories",
 "catalog.manage":"Manage vehicle catalogue and categories"
};
export default function AdminAccountsPage(){
 const {user}=useAuth();
 const [items,setItems]=useState<AdminAccount[]>([]);
 const [permissions,setPermissions]=useState<AdminPermission[]>([]);
 const [selected,setSelected]=useState<Record<string,AdminPermission[]>>({});
 const [username,setUsername]=useState("");
 const [fullName,setFullName]=useState("");
 const [password,setPassword]=useState("");
 const [newPermissions,setNewPermissions]=useState<AdminPermission[]>(["dashboard.view"]);
 const [loading,setLoading]=useState(true);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 const [message,setMessage]=useState("");
 async function load(){setLoading(true);setError("");try{const result=await administratorService.list();setItems(result.items);setPermissions(result.availablePermissions);setSelected(Object.fromEntries(result.items.map(item=>[item.id,item.permissions])));}catch(err){setError(err instanceof Error?err.message:"Unable to load administrator accounts.");}finally{setLoading(false);}}
 useEffect(()=>{if(user?.role==="super_admin")void load();else setLoading(false);},[user?.role]);
 function toggle(list:AdminPermission[],key:AdminPermission,set:(value:AdminPermission[])=>void){set(list.includes(key)?list.filter(item=>item!==key):[...list,key]);}
 async function create(event:FormEvent){event.preventDefault();setBusy(true);setError("");setMessage("");try{const result=await administratorService.create({username,fullName,password,permissions:newPermissions});setMessage(`Created ${result.id}. Share the username and initial password securely with the employee.`);setUsername("");setFullName("");setPassword("");setNewPermissions(["dashboard.view"]);await load();}catch(err){setError(err instanceof Error?err.message:"Unable to create administrator.");}finally{setBusy(false);}}
 async function save(item:AdminAccount){setBusy(true);setError("");setMessage("");try{await administratorService.update(item.id,{permissions:selected[item.id]||[],status:item.status});setMessage(`Updated permissions for ${item.id}.`);await load();}catch(err){setError(err instanceof Error?err.message:"Unable to update administrator.");}finally{setBusy(false);}}
 async function toggleStatus(item:AdminAccount){setBusy(true);setError("");try{await administratorService.update(item.id,{status:item.status==="active"?"disabled":"active"});await load();}catch(err){setError(err instanceof Error?err.message:"Unable to update account status.");}finally{setBusy(false);}}
 if(user?.role!=="super_admin")return <MainLayout><section className="admin-dashboard"><Badge tone="neutral">SUPER ADMIN ONLY</Badge><h1>Administrator management.</h1><p>Only the Super Admin can create or manage employee accounts.</p></section></MainLayout>;
 return <MainLayout><section className="admin-dashboard">
  <span className="eyebrow">SUPER ADMIN CONTROL</span><h1>Manage administrators.</h1><p>Create employee accounts and assign only the permissions required for their work.</p>
  {error&&<div className="auth-error" role="alert">{error}</div>}{message&&<div className="auth-success" role="status">{message}</div>}
  <form className="admin-account-create" onSubmit={create}>
   <h2><UserPlus size={19}/> Create employee account</h2>
   <Input label="Employee full name" value={fullName} onChange={e=>setFullName(e.target.value)} required/>
   <Input label="Username" value={username} onChange={e=>setUsername(e.target.value)} required autoComplete="off"/>
   <Input label="Strong initial password" type="password" value={password} onChange={e=>setPassword(e.target.value)} required autoComplete="new-password"/>
   <p className="route-note">At least 14 characters, including uppercase and lowercase letters, a number, and a symbol.</p>
   <h3>Assign permissions</h3>
   <div className="admin-permission-grid">{permissions.map(key=><label key={key} className="admin-permission-option"><input type="checkbox" checked={newPermissions.includes(key)} onChange={()=>toggle(newPermissions,key,setNewPermissions)}/><span>{labels[key]}</span></label>)}</div>
   <Button type="submit" disabled={busy||newPermissions.length===0}><UserPlus size={16}/> Create employee</Button>
  </form>
  <div className="admin-account-list-heading"><h2>Existing employee accounts</h2><button className="admin-refresh" onClick={()=>void load()}><RefreshCw size={14}/> Refresh</button></div>
  {loading?<div className="catalog-state">Loading administrator accounts…</div>:items.filter(item=>item.role==="admin").length===0?<div className="catalog-state">No employee accounts have been created yet.</div>:<div className="admin-account-list">{items.filter(item=>item.role==="admin").map(item=><article key={item.id} className="admin-account-card">
   <div className="admin-account-heading"><div><b>{item.full_name}</b><small>{item.id} · @{item.username}</small></div><Badge tone={item.status==="active"?"success":"neutral"}>{item.status}</Badge></div>
   <div className="admin-permission-grid">{permissions.map(key=><label key={key} className="admin-permission-option"><input type="checkbox" checked={(selected[item.id]||[]).includes(key)} onChange={()=>setSelected(current=>({...current,[item.id]:(current[item.id]||[]).includes(key)?current[item.id].filter(value=>value!==key):[...(current[item.id]||[]),key]}))}/><span>{labels[key]}</span></label>)}</div>
   <div className="admin-account-actions"><Button onClick={()=>void save(item)} disabled={busy}><Save size={14}/> Save permissions</Button><button className="admin-refresh" disabled={busy} onClick={()=>void toggleStatus(item)}>{item.status==="active"?"Disable account":"Enable account"}</button></div>
  </article>)}</div>}
  <div className="admin-entry-foot"><ShieldCheck size={15}/><span>Super Admin has full access and cannot be modified from this list.</span></div>
 </section></MainLayout>;
}
