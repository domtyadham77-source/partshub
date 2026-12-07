import {Search} from "lucide-react";
import {useLanguage} from "../../contexts/LanguageContext";
import type {ProductCategoryItem} from "../../services/categories";
type Props={query:string;onQueryChange:(value:string)=>void;categoryId:string;onCategoryChange:(value:string)=>void;categories:ProductCategoryItem[]};
export default function ProductFilters({query,onQueryChange,categoryId,onCategoryChange,categories}:Props){
 const {t,language}=useLanguage();
 return <div className="catalog-controls"><label className="catalog-search"><Search size={17}/><input value={query} onChange={e=>onQueryChange(e.target.value)} placeholder={t("Search name, vehicle or seller")} aria-label={t("Search products")}/></label><div className="category-tabs"><button className={categoryId==="All"?"selected":""} onClick={()=>onCategoryChange("All")}>{t("All")}</button>{categories.map(item=><button key={item.id} className={categoryId===item.id?"selected":""} onClick={()=>onCategoryChange(item.id)}>{language==="ar"?item.nameAr:item.nameEn}</button>)}</div></div>;
}
