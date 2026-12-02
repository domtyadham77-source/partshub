import {useLanguage} from "../../contexts/LanguageContext";\nexport default function Loader({ label = "Loading..." }: { label?: string }) {\n const {t}=useLanguage();
  return <div className="ph-loader" role="status"><span className="ph-spinner"/><span>{t(label)}</span></div>;
}
