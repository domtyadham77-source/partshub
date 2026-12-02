import { Link } from "react-router-dom";
import { ShoppingBag } from "lucide-react";
import "./CartEmptyState.css";
import {useLanguage} from "../../contexts/LanguageContext";
export default function CartEmptyState(){const {t}=useLanguage();return <div className="cart-empty"><ShoppingBag size={42}/><h2>{t("Your cart is empty")}</h2><p>{t("Find the parts you need and add them here.")}</p><Link className="ph-link-button" to="/">{t("Explore marketplace")}</Link></div>;}
