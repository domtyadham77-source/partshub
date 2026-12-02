import { Link,Navigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import MainLayout from "../components/layout/MainLayout";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import {useLanguage} from "../contexts/LanguageContext";
export default function AccountPage(){
 const {user,loading,logout}=useAuth();const {t}=useLanguage();
 if(loading)return <MainLayout><section className="route-panel"><p>{t("Loading your account…")}</p></section></MainLayout>;
 if(user?.role==="admin")return <Navigate to="/admin/dashboard" replace/>;
 if(!user)return <MainLayout><section className="route-panel"><Badge>{t("Account")}</Badge><h1>{t("Sign in to continue.")}</h1><p>{t("Your profile and orders are available after signing in.")}</p><Link className="ph-link-button" to="/login">{t("Sign in")}</Link></section></MainLayout>;
 return <MainLayout><section className="route-panel"><Badge>{user.role.toUpperCase()}</Badge><h1>{t("Hello,")} {user.fullName.split(" ")[0]}.</h1><p>{user.email}</p><p>{t("Account status:")} {t(user.status)}</p><div className="route-links"><Link to="/orders">{t("My orders")}</Link><Link to="/favorites">{t("Saved parts")}</Link><Link to="/notifications">{t("Notifications")}</Link>{user.role==="merchant"&&<Link to="/merchant">{t("Seller workspace")}</Link>}</div><Button variant="secondary" onClick={()=>void logout()}>{t("Sign out")}</Button></section></MainLayout>;
}
