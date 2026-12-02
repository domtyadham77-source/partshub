import { useEffect,useState } from "react";
import { Users,Store,Package,ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import MainLayout from "../components/layout/MainLayout";
import Badge from "../components/ui/Badge";
import { adminService } from "../services/admin";
import {useLanguage} from "../contexts/LanguageContext";
export default function AdminDashboardPage(){
 const {t}=useLanguage();
 const [stats,setStats]=useState<{users:number;pendingMerchants:number;products:number}|null>(null);const [error,setError]=useState("");
 useEffect(()=>{adminService.overview().then(setStats).catch(err=>setError(err instanceof Error?err.message:t("Unable to load admin overview.")))},[]);
 return <MainLayout><section className="admin-dashboard"><span className="eyebrow">{t("CONTROL CENTER")}</span><h1>{t("Marketplace overview.")}</h1><p>{t("Monitor platform activity and review seller access.")}</p>{error&&<div className="auth-error">{error}</div>}<div className="admin-stat-grid"><article><Users/><span>{t("Total accounts")}</span><b>{stats?stats.users:"—"}</b></article><article><Store/><span>{t("Pending merchants")}</span><b>{stats?stats.pendingMerchants:"—"}</b></article><article><Package/><span>{t("Product listings")}</span><b>{stats?stats.products:"—"}</b></article></div><div className="admin-action-list"><Link className="admin-action-link" to="/admin/merchants">{t("Review merchant applications")} <ArrowUpRight size={16}/></Link><Link className="admin-action-link" to="/admin/products">{t("Review product listings")} <ArrowUpRight size={16}/></Link><Link className="admin-action-link" to="/admin/users">{t("Manage user accounts")} <ArrowUpRight size={16}/></Link><Link className="admin-action-link" to="/admin/orders">{t("View marketplace orders")} <ArrowUpRight size={16}/></Link><Link className="admin-action-link" to="/admin/support">{t("Open support inbox")} <ArrowUpRight size={16}/></Link><Link className="admin-action-link" to="/admin/notifications">{t("Send user notification")} <ArrowUpRight size={16}/></Link><Link className="admin-action-link" to="/admin/reports">{t("View marketplace reports")} <ArrowUpRight size={16}/></Link><Link className="admin-action-link" to="/admin/categories">{t("View product categories")} <ArrowUpRight size={16}/></Link><Link className="admin-action-link" to="/admin/settings">{t("Preview system settings")} <ArrowUpRight size={16}/></Link></div><Badge tone="neutral">{t("Admin tools are available only to manually promoted administrator accounts.")}</Badge></section></MainLayout>;
}
