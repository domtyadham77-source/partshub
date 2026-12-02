import type { ReactNode } from "react";
import {useLocation} from "react-router-dom";
import {useAuth} from "../../contexts/AuthContext";
import Header from "./Header";
import Footer from "./Footer";

export default function MainLayout({ children }: { children: ReactNode }) {
  const {user}=useAuth();
  const location=useLocation();
  const isAdminArea=user?.role==="admin"&&location.pathname.startsWith("/admin/");
  return <div className={`app-shell ${isAdminArea?"admin-app-shell":""}`}><Header/><main className="route-content">{children}</main>{!isAdminArea&&<Footer/>}</div>;
}
