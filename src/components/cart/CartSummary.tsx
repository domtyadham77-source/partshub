import { Link } from "react-router-dom";
import { formatCurrency } from "../../utils/formatCurrency";
import "./CartSummary.css";
import {useLanguage} from "../../contexts/LanguageContext";
export default function CartSummary({subtotal}:{subtotal:number}){const {t}=useLanguage();
 return <aside className="cart-summary"><h2>{t("Order summary")}</h2><div><span>{t("Subtotal")}</span><b>{formatCurrency(subtotal)}</b></div><div><span>{t("Delivery")}</span><span>{t("Confirmed by seller")}</span></div><div className="cart-total"><span>{t("Estimated total")}</span><b>{formatCurrency(subtotal)}</b></div><Link className="ph-button ph-button-primary checkout-link" to="/checkout">{t("Continue to checkout")}</Link><p>{t("Orders are split by seller. Cash on delivery is currently enabled; sellers confirm stock before fulfillment.")}</p></aside>;
}
