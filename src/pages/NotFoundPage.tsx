import { Link } from "react-router-dom";
import {useLanguage} from "../contexts/LanguageContext";
export default function NotFoundPage() {\n  const {t}=useLanguage();
  return <section className="route-panel"><span className="eyebrow">{t("404 / PAGE NOT FOUND")}</span><h1>{t("This road ends here.")}</h1><p>{t("The page may have moved, or the link may be incorrect.")}</p><Link className="ph-link-button" to="/">{t("Back to marketplace")}</Link></section>;
}
