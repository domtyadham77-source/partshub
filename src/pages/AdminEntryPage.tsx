import { useState,type FormEvent } from "react";
import { Navigate,useNavigate } from "react-router-dom";
import { Eye,EyeOff,LockKeyhole,ShieldCheck } from "lucide-react";
import MainLayout from "../components/layout/MainLayout";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";
import { useAuth } from "../contexts/AuthContext";
import { ApiRequestError } from "../services/api";
import { authService } from "../services/auth";
import { useLanguage } from "../contexts/LanguageContext";

export default function AdminEntryPage(){
 const {user,loading,adminLogin}=useAuth();
 const navigate=useNavigate();
 const {t}=useLanguage();
 const [username,setUsername]=useState("");
 const [password,setPassword]=useState("");
 const [success,setSuccess]=useState("");
 const [bootstrapToken,setBootstrapToken]=useState("");
 const [visible,setVisible]=useState(false);
 const [error,setError]=useState("");
 const [setupAvailable,setSetupAvailable]=useState(false);
 const [setupMode,setSetupMode]=useState(false);
 const [busy,setBusy]=useState(false);

 if(loading)return <MainLayout><section className="admin-entry-page"><div className="admin-entry-card"><span className="admin-entry-spinner"/></div></section></MainLayout>;
 if(user?.role==="admin"||user?.role==="super_admin")return <Navigate to="/admin/dashboard" replace/>;

 async function submit(event:FormEvent){
  event.preventDefault();setError("");setBusy(true);
  try{
   if(setupMode){
    await authService.adminBootstrap({bootstrapToken});
    setSetupMode(false);
    setSetupAvailable(false);
    setBootstrapToken("");
    setUsername("");
    setPassword("");
    setSuccess(t("Super Admin account created. Sign in with the username and password configured in Cloudflare."));
    return;
   }
   await adminLogin(username,password);
   navigate("/admin/dashboard",{replace:true});
  }catch(err){
   if(err instanceof ApiRequestError&&err.code==="SUPER_ADMIN_NOT_INITIALIZED")setSetupAvailable(true);
   setError(err instanceof ApiRequestError?err.message:t("Unable to sign in. Please try again."));
  }finally{setBusy(false);}
 }
 return <MainLayout>
  <section className="admin-entry-page">
   <div className="admin-entry-card">
    <div className="admin-entry-icon"><ShieldCheck size={27}/></div>
    <span className="eyebrow">{t("PARTS HUB CONTROL CENTER")}</span>
    <h1>{setupMode?t("Initialize Super Admin"):t("Administrator sign in")}</h1>
    <p>{setupMode?t("Create the first Super Admin account using the one-time Cloudflare setup secret."):t("Super Admin and authorized employees sign in here with their own credentials.")}</p>
    <form onSubmit={submit}>
     {!setupMode&&<Input label={t("Username")} name="admin-username" autoComplete="username" required value={username} onChange={event=>setUsername(event.target.value)} placeholder={t("Enter administrator username")}/>}
     {setupMode&&<Input label={t("One-time setup secret")} name="admin-bootstrap-token" type="password" required value={bootstrapToken} onChange={event=>setBootstrapToken(event.target.value)} placeholder={t("Enter Cloudflare bootstrap secret")}/>}
     {!setupMode&&<div className="admin-password-wrap">
      <Input label={t("Password")} name="admin-password" type={visible?"text":"password"} autoComplete="current-password" required value={password} onChange={event=>setPassword(event.target.value)} placeholder={setupMode?t("Create a strong password"):t("Enter your password")} className="admin-password-input"/>
      <button className="admin-password-toggle" type="button" onClick={()=>setVisible(value=>!value)} aria-label={visible?t("Hide password"):t("Show password")} title={visible?t("Hide password"):t("Show password")}>{visible?<EyeOff size={18}/>:<Eye size={18}/>}</button>
     </div>}
     {setupMode&&<p className="route-note">{t("The first Super Admin credentials are read securely from this Cloudflare environment. Enter the one-time setup secret to initialize the account.")}</p>}
     {error&&<div className="auth-error" role="alert">{error}</div>}
     {success&&<div className="auth-success" role="status">{success}</div>}
     <Button type="submit" disabled={busy}>{busy?t("Please wait…"):setupMode?t("Create Super Admin"):t("Enter control panel")}</Button>
    </form>
    {setupAvailable&&!setupMode&&<button className="admin-refresh" type="button" onClick={()=>{setSetupMode(true);setError("");setSuccess("");}}>{t("Initialize the first Super Admin account")}</button>}
    {setupMode&&<button className="admin-refresh" type="button" onClick={()=>{setSetupMode(false);setError("");setSuccess("");}}>{t("Back to administrator sign in")}</button>}
    <div className="admin-entry-foot"><LockKeyhole size={14}/><span>{t("Secure administrator access")}</span></div>
   </div>
  </section>
 </MainLayout>;
}
