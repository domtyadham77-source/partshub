import { useEffect,useState } from "react";
import { Users,Store,Package,ArrowUpRight } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { Link } from "react-router-dom";
import MainLayout from "../components/layout/MainLayout";
import Badge from "../components/ui/Badge";
import { adminService } from "../services/admin";
export default function AdminDashboardPage(){
 const {user}=useAuth();
 const [stats,setStats]=useState<{users:number;pendingMerchants:number;products:number}|null>(null);const [error,setError]=useState("");
 const can=(permission:string)=>user?.role==="super_admin"||!!user?.permissions?.includes(permission);
 useEffect(()=>{if(can("dashboard.view"))adminService.overview().then(setStats).catch(err=>setError(err instanceof Error?err.message:"Unable to load admin overview."))},[user?.role,user?.permissions]);
 return <MainLayout><section className="admin-dashboard"><span className="eyebrow">CONTROL CENTER</span><h1>Marketplace overview.</h1><p>Monitor platform activity and review seller access.</p>{error&&<div className="auth-error">{error}</div>}{can("dashboard.view")&&<div className="admin-stat-grid"><article><Users/><span>Total accounts</span><b>{stats?stats.users:"—"}</b></article><article><Store/><span>Pending merchants</span><b>{stats?stats.pendingMerchants:"—"}</b></article><article><Package/><span>Product listings</span><b>{stats?stats.products:"—"}</b></article></div>}<div className="admin-action-list">
 {user?.role==="super_admin"&&<Link className="admin-action-link" to="/admin/accounts">Manage administrator employees <ArrowUpRight size={16}/></Link>}
 {can("merchants.view")&&<Link className="admin-action-link" to="/admin/merchants">Review merchant applications <ArrowUpRight size={16}/></Link>}
 {can("products.view")&&<Link className="admin-action-link" to="/admin/products">Review product listings <ArrowUpRight size={16}/></Link>}
 {can("users.view")&&<Link className="admin-action-link" to="/admin/users">Manage user accounts <ArrowUpRight size={16}/></Link>}
 {can("orders.view")&&<Link className="admin-action-link" to="/admin/orders">View marketplace orders <ArrowUpRight size={16}/></Link>}
 {can("support.view")&&<Link className="admin-action-link" to="/admin/support">Open support inbox <ArrowUpRight size={16}/></Link>}
 {can("notifications.view")&&<Link className="admin-action-link" to="/admin/notifications">View user notifications <ArrowUpRight size={16}/></Link>}
 {can("reports.view")&&<Link className="admin-action-link" to="/admin/reports">View marketplace reports <ArrowUpRight size={16}/></Link>}
 {user?.role==="super_admin"&&<><Link className="admin-action-link" to="/admin/categories">Manage product categories <ArrowUpRight size={16}/></Link><Link className="admin-action-link" to="/admin/vehicle-catalog">Manage vehicle catalogue <ArrowUpRight size={16}/></Link><Link className="admin-action-link" to="/admin/settings">System settings <ArrowUpRight size={16}/></Link></>}
 {user?.role!=="super_admin"&&can("catalog.view")&&<Link className="admin-action-link" to="/admin/vehicle-catalog">View vehicle catalogue <ArrowUpRight size={16}/></Link>}
 </div><Badge tone="neutral">{user?.role==="super_admin"?"Super Admin · Full access":"Employee administrator · Assigned permissions only"}</Badge></section></MainLayout>;
}
