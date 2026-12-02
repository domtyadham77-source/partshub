import { useState,type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft,MailCheck } from "lucide-react";
import MainLayout from "../components/layout/MainLayout";
import Input from "../components/ui/Input";
import Button from "../components/ui/Button";
import { authService } from "../services/auth";
import { ApiRequestError } from "../services/api";
import {useLanguage} from "../contexts/LanguageContext";
export default function ForgotPasswordPage(){const {t}=useLanguage();
 const [email,setEmail]=useState("");const [error,setError]=useState("");const [sent,setSent]=useState(false);const [busy,setBusy]=useState(false);
 async function submit(e:FormEvent){e.preventDefault();setError("");setBusy(true);try{await authService.requestPasswordReset(email.trim().toLowerCase());setSent(true)}catch(err){setError(err instanceof ApiRequestError?err.message:t("Unable to submit the request. Please try again."))}finally{setBusy(false)}}
 return <MainLayout><section className="auth-page"><Link to="/login" className="auth-back"><ArrowLeft size={15}/> {t("Back to sign in")}</Link><div className="auth-card"><div className="auth-icon"><MailCheck/></div><span className="eyebrow">{t("ACCOUNT RECOVERY")}</span><h1>{t("Forgot your password?")}</h1>{sent?<div className="auth-success" role="status">{t("If an account matches that email, recovery instructions will be sent when email delivery is configured. Check your inbox later, including spam.")}</div>:<><p>{t("Enter the email address linked to your account.")}</p><form onSubmit={submit}><Input label={t("Email address")} name="email" type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder={t("you@example.com")}/>{error&&<div className="auth-error" role="alert">{error}</div>}<Button type="submit" disabled={busy}>{busy?t("Sending…"):t("Continue")}</Button></form></>}<div className="auth-inline"><span>{t("Remembered it?")} <Link to="/login">{t("Sign in")}</Link></span></div></div></section></MainLayout>;
}
