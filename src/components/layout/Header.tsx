import {useState} from "react";
import {Link,NavLink,useNavigate} from "react-router-dom";
import {Menu,X,Heart,Bell,UserRound,ShoppingCart,Settings,LogIn,Package,Store,Wrench,LayoutDashboard,Users,ClipboardList,Tags,BarChart3,SlidersHorizontal,Building2} from "lucide-react";
import {useNotifications} from "../../contexts/NotificationContext";
import {useAuth} from "../../contexts/AuthContext";
import {useCart} from "../../contexts/CartContext";
import {useLanguage} from "../../contexts/LanguageContext";

export default function Header(){
 const [menuOpen,setMenuOpen]=useState(false);
 const {user,loading}=useAuth();
 const {unreadCount}=useNotifications();
 const {language,setLanguage,t}=useLanguage();
 const {count}=useCart();
 const navigate=useNavigate();
 const close=()=>setMenuOpen(false);
 const isAdmin=!loading&&user?.role==="admin";
 const languageLabel=language==="en"?"AR":"EN";
 return <header className={`shared-header ${isAdmin?"admin-shared-header":""}`}>
  <Link className="brand" to={isAdmin?"/admin/dashboard":"/"} aria-label="Parts Hub home" onClick={close}><img className="brand-logo" src="/brand/parts-hub-wordmark.png" alt="Parts Hub"/></Link>
  {!isAdmin&&<nav className="shared-desktop-nav" aria-label="Main navigation"><NavLink to="/cars">{t("Car parts")}</NavLink><NavLink to="/motorcycles">{t("Motorcycles")}</NavLink><NavLink to="/workshops">{t("Workshops")}</NavLink><NavLink to="/sell">{t("Sell with us")}</NavLink></nav>}
  <div className="shared-header-actions">
   <button type="button" className="language-toggle language-toggle-compact" onClick={()=>setLanguage(language==="en"?"ar":"en")} aria-label={language==="en"?"Switch to Arabic":"Switch to English"}>{languageLabel}</button>
   {isAdmin&&<Link className="admin-marketplace-button" to="/" aria-label="Open marketplace"><Store size={15}/><span>{t("Marketplace")}</span></Link>}
   {!loading&&user&&!isAdmin&&<><Link className="header-icon-button" to="/favorites" aria-label="Saved parts"><Heart size={18}/></Link><Link className="header-icon-button" to="/cart" aria-label={`Shopping cart, ${count} items`}><ShoppingCart size={18}/>{count>0&&<b>{count}</b>}</Link><Link className="header-icon-button" to="/notifications" aria-label={`${unreadCount} unread notifications`}><Bell size={18}/>{unreadCount>0&&<b>{unreadCount}</b>}</Link></>}
   <button type="button" className="hamburger-button" aria-label={menuOpen?"Close menu":"Open menu"} aria-expanded={menuOpen} onClick={()=>setMenuOpen(v=>!v)}>{menuOpen?<X size={21}/>:<Menu size={21}/>}</button>
  </div>
  {menuOpen&&<><button className="menu-backdrop" aria-label="Close menu" onClick={close}/><aside className="hamburger-panel" aria-label={isAdmin?"Admin tools":"Site menu"}>
   <div className="hamburger-panel-heading"><strong>{isAdmin?"Admin tools":t("Menu")}</strong><button type="button" className="menu-close" onClick={close} aria-label="Close menu"><X size={19}/></button></div>
   <div className="hamburger-links">
    {isAdmin?<><Link to="/admin/dashboard" onClick={close}><LayoutDashboard size={17}/>Dashboard</Link><Link to="/admin/users" onClick={close}><Users size={17}/>Account management</Link><Link to="/admin/merchants" onClick={close}><Building2 size={17}/>Companies & sellers</Link><Link to="/admin/products" onClick={close}><Package size={17}/>Products & items</Link><Link to="/admin/categories" onClick={close}><Tags size={17}/>Brands, models & categories</Link><Link to="/admin/orders" onClick={close}><ClipboardList size={17}/>Orders</Link><Link to="/admin/reports" onClick={close}><BarChart3 size={17}/>Reports & analytics</Link><Link to="/admin/support" onClick={close}><Wrench size={17}/>Support tools</Link><Link to="/admin/notifications" onClick={close}><Bell size={17}/>Notifications</Link><Link to="/admin/settings" onClick={close}><SlidersHorizontal size={17}/>Platform settings</Link></>:<><Link to="/cars" onClick={close}><Package size={17}/>{t("Car parts")}</Link><Link to="/motorcycles" onClick={close}><Package size={17}/>{t("Motorcycles")}</Link><Link to="/workshops" onClick={close}><Wrench size={17}/>{t("Workshops")}</Link><Link to="/sell" onClick={close}><Store size={17}/>{t("Sell with us")}</Link>{user&&<><Link to="/account" onClick={close}><UserRound size={17}/>{t("Account")}</Link><Link to="/orders" onClick={close}><ShoppingCart size={17}/>{t("My orders")}</Link><Link to="/settings" onClick={close}><Settings size={17}/>{t("Settings")}</Link></>}</>}
   </div>
   <div className="hamburger-account">
    {!loading&&!user&&<><p>{t("Sign in to add items to your cart and place an order.")}</p><button className="menu-primary-action" onClick={()=>{close();navigate("/login")}}><LogIn size={16}/>{t("Sign in")}</button></>}
    {!loading&&user&&<><Link to={isAdmin?"/admin/dashboard":"/account"} onClick={close}><UserRound size={16}/>{user.fullName}</Link>{!isAdmin&&<button className="menu-secondary-action" onClick={()=>{close();navigate("/settings")}}><Settings size={16}/>{t("Settings")}</button>}</>}
   </div>
  </aside></>}
 </header>;
}
