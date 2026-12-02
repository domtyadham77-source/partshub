import { CheckCircle2,AlertCircle,Info,AlertTriangle,X } from "lucide-react";
import "./Toast.css";
import {useLanguage} from "../../contexts/LanguageContext";
export type ToastKind="success"|"error"|"info"|"warning";
export default function Toast({message,type="info",onClose}:{message:string;type?:ToastKind;onClose:()=>void}){
 const {t}=useLanguage();const Icon=type==="success"?CheckCircle2:type==="error"?AlertCircle:type==="warning"?AlertTriangle:Info;
 return <div className={`ph-toast ph-toast-${type}`} role="status"><Icon size={17}/><span>{t(message)}</span><button type="button" aria-label={t("Dismiss notification")} onClick={onClose}><X size={15}/></button></div>;
}
