import {useLanguage} from "../../contexts/LanguageContext";
export default function Loader({ label = "Loading..." }: { label?: string }) {
 const {t}=useLanguage();
  return <div className="ph-loader" role="status"><span className="ph-spinner"/><span>{t(label)}</span></div>;
}
