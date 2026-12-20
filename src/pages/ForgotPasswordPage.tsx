import { Link } from "react-router-dom";
import { ArrowLeft,LifeBuoy,ShieldCheck } from "lucide-react";
import MainLayout from "../components/layout/MainLayout";
import {useLanguage} from "../contexts/LanguageContext";
export default function ForgotPasswordPage(){
 const {t}=useLanguage();
 return <MainLayout><section className="auth-page"><Link to="/login" className="auth-back"><ArrowLeft size={15}/> {t("Back to sign in")}</Link><div className="auth-card"><div className="auth-icon"><LifeBuoy/></div><span className="eyebrow">ACCOUNT RECOVERY</span><h1>{t("Need help accessing your account?")}</h1><p>{t("Automated password-reset email is not enabled yet. Contact Parts Hub support so the team can verify your account and guide you through a safe reset.")}</p><div className="auth-success" role="note"><ShieldCheck size={17}/><span>{t("Never send your current password or a verification code to anyone. Support should verify account ownership before a reset.")}</span></div><div className="auth-inline"><Link to="/contact">{t("Contact Parts Hub")}</Link><span> · </span><Link to="/login">{t("Return to sign in")}</Link></div></div></section></MainLayout>;
}
