import { useEffect,useState } from "react";
import { Link } from "react-router-dom";
import MainLayout from "../components/layout/MainLayout";
import Badge from "../components/ui/Badge";
import { ordersService,type OrderSummary } from "../services/orders";
import { formatCurrency } from "../utils/formatCurrency";
import {useLanguage} from "../contexts/LanguageContext";
const tone=(status:string)=>status==="delivered"||status==="accepted"?"success":status==="rejected"||status==="cancelled"?"neutral":"orange";
export default function OrdersPage(){const {t}=useLanguage();
 const [items,setItems]=useState<OrderSummary[]>([]);const [loading,setLoading]=useState(true);const [error,setError]=useState("");
 useEffect(()=>{ordersService.list().then(result=>setItems(result.items)).catch(err=>setError(err instanceof Error?err.message:t("Unable to load orders."))).finally(()=>setLoading(false))},[]);
 return <MainLayout><section className="orders-page"><span className="eyebrow">{t("YOUR PURCHASES")}</span><h1>{t("Order history.")}</h1>{error&&<div className="auth-error">{error}</div>}{loading?<div className="catalog-state">{t("Loading orders…")}</div>:items.length===0?<div className="cart-empty"><h2>{t("No orders yet")}</h2><p>{t("Your confirmed order requests will appear here.")}</p><Link className="ph-link-button" to="/">{t("Explore marketplace")}</Link></div>:<div className="orders-list">{items.map(order=><Link className="order-card" to={`/orders/${order.id}`} key={order.id}><div><b>{order.order_number}</b><small>{new Date(order.created_at).toLocaleDateString()} · {order.store_name||t("Parts Hub seller")}</small></div><div><Badge tone={tone(order.status)}>{t(order.status)}</Badge><strong>{formatCurrency(order.total_piasters/100)}</strong></div></Link>)}</div>}</section></MainLayout>;
}
