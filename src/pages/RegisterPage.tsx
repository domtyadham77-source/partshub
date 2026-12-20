import { useState,type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft,UserRoundPlus,Eye,EyeOff,CheckCircle2 } from "lucide-react";
import MainLayout from "../components/layout/MainLayout";
import Input from "../components/ui/Input";
import Button from "../components/ui/Button";
import { useAuth } from "../contexts/AuthContext";
import { ApiRequestError } from "../services/api";
import {useLanguage} from "../contexts/LanguageContext";

type FieldErrors={fullName?:string;email?:string;password?:string};
export default function RegisterPage(){
 const {register}=useAuth();const {t}=useLanguage();
 const [fullName,setFullName]=useState("");const [email,setEmail]=useState("");const [phone,setPhone]=useState("");
 const [password,setPassword]=useState("");const [showPassword,setShowPassword]=useState(false);
 const [role,setRole]=useState<"customer"|"merchant">("customer");
 const [businessType,setBusinessType]=useState<"parts_store"|"garage"|"maintenance_center"|"motorcycle_workshop">("parts_store");
 const [error,setError]=useState("");const [fieldErrors,setFieldErrors]=useState<FieldErrors>({});const [busy,setBusy]=useState(false);const [createdRole,setCreatedRole]=useState<"customer"|"merchant"|null>(null);
 async function submit(e:FormEvent){
  e.preventDefault();setError("");setFieldErrors({});
  const next:FieldErrors={};
  if(fullName.trim().length<2||fullName.trim().length>90)next.fullName=t("Enter a name between 2 and 90 characters.");
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())||email.trim().length>254)next.email=t("Enter a valid email address.");
  if(password.length<10||password.length>128)next.password=t("Use a password between 10 and 128 characters.");
  if(Object.keys(next).length){setFieldErrors(next);return;}
  setBusy(true);
  try{
   const created=await register({fullName:fullName.trim(),email:email.trim().toLowerCase(),phone:phone.trim()||undefined,password,role,businessType});
   if(created.role!=="customer"&&created.role!=="merchant")throw new Error("Unexpected account role returned by registration.");
   setCreatedRole(created.role);
  }catch(err){
   if(err instanceof ApiRequestError){
    if(err.fields)setFieldErrors(err.fields as FieldErrors);
    if(err.code==="EMAIL_ALREADY_REGISTERED")setFieldErrors({email:err.message});
    else if(!err.fields)setError(err.message);
   }else setError("Unable to create your account. Please try again.");
  }finally{setBusy(false)}
 }
 if(createdRole)return <MainLayout><section className="auth-page"><div className="auth-card"><div className="auth-icon"><CheckCircle2/></div><span className="eyebrow">PARTS HUB ACCOUNT</span><h1>{createdRole==="merchant"?t("Seller application received.") : t("Your account is ready.")}</h1>{createdRole==="merchant"?<div className="auth-success" role="status">{t("Your seller account is pending review. You can sign in, but listing and selling features will be enabled after the marketplace team approves your application.")}</div>:<div className="auth-success" role="status">{t("Your customer account has been created successfully. You can now explore the marketplace.")}</div>}<div className="auth-inline"><Link to={createdRole==="merchant"?"/merchant":"/"}>{createdRole==="merchant"?t("Continue to seller area"):t("Explore Parts Hub")}</Link></div></div></section></MainLayout>;
 return <MainLayout><section className="auth-page"><Link to="/" className="auth-back"><ArrowLeft size={15}/> Back to marketplace</Link><div className="auth-card"><div className="auth-icon"><UserRoundPlus/></div><span className="eyebrow">{t("JOIN THE MARKETPLACE")}</span><h1>{t("Make it yours.")}</h1><p>{t("Create one account to get started with Parts Hub.")}</p><form onSubmit={submit}>
  <Input label={t("Full name")} name="name" autoComplete="name" required minLength={2} maxLength={90} value={fullName} error={fieldErrors.fullName} onChange={e=>{setFullName(e.target.value);setFieldErrors(v=>({...v,fullName:undefined}))}} placeholder="Your full name"/>
  <Input label={t("Email address")} name="email" type="email" autoComplete="email" required value={email} error={fieldErrors.email} onChange={e=>{setEmail(e.target.value);setFieldErrors(v=>({...v,email:undefined}))}} placeholder="you@example.com"/>
  <Input label={t("Phone number (optional)")} name="tel" type="tel" autoComplete="tel" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="+20…"/>
  <div className="ph-field"><label>{t("Account type")}</label><div className="role-options"><button type="button" className={role==="customer"?"selected":""} onClick={()=>setRole("customer")}>{t("I want to buy")}</button><button type="button" className={role==="merchant"?"selected":""} onClick={()=>setRole("merchant")}>{t("I want to sell")}</button></div></div>
  {role==="merchant"&&<div className="ph-field"><label htmlFor="business-type">{t("Business type")}</label><select id="business-type" className="ph-input" value={businessType} onChange={e=>setBusinessType(e.target.value as typeof businessType)}><option value="parts_store">{t("Parts store / trader")}</option><option value="garage">{t("Garage / workshop")}</option><option value="maintenance_center">{t("Maintenance center")}</option><option value="motorcycle_workshop">{t("Motorcycle workshop")}</option></select></div>}
  <div className="ph-field"><label htmlFor="register-password">{t("Password")}</label><div style={{position:"relative"}}><input id="register-password" className={`ph-input ${fieldErrors.password?"has-error":""}`} style={{paddingRight:"94px"}} name="new-password" type={showPassword?"text":"password"} autoComplete="new-password" required minLength={10} maxLength={128} value={password} onChange={e=>{setPassword(e.target.value);setFieldErrors(v=>({...v,password:undefined}))}} placeholder="Create a strong password" aria-describedby={fieldErrors.password?"register-password-error":"register-password-hint"}/><button type="button" onClick={()=>setShowPassword(value=>!value)} aria-label={showPassword?"Hide password":"Show password"} aria-pressed={showPassword} style={{position:"absolute",right:"14px",top:"50%",transform:"translateY(-50%)",display:"inline-flex",alignItems:"center",gap:"5px",border:0,background:"transparent",color:"#FF9500",fontSize:"11px",fontWeight:800,letterSpacing:".4px",padding:"7px 3px"}}>{showPassword?<EyeOff size={17}/>:<Eye size={17}/>}{showPassword?"HIDE":"SHOW"}</button></div>{fieldErrors.password?<small id="register-password-error" className="field-error">{fieldErrors.password}</small>:<small id="register-password-hint" className="field-hint">{t("At least 10 characters.")}</small>}</div>
  {error&&<div className="auth-error" role="alert">{error}</div>}<Button type="submit" disabled={busy}>{busy?t("Creating account…"):t("Create account")}</Button>
 </form><div className="auth-inline"><span>{t("Already registered?")} <Link to="/login">{t("Sign in")}</Link></span></div><p className="auth-legal">{t("Merchant accounts may require review before selling features are enabled.")}</p></div></section></MainLayout>;
}
