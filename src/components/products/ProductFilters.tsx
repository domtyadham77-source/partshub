import {useEffect,useState} from "react";
import {Search} from "lucide-react";
import {useLanguage} from "../../contexts/LanguageContext";
import {categoriesService,type ProductCategoryItem,type ProductSubcategoryItem} from "../../services/categories";
type Props={query:string;onQueryChange:(value:string)=>void;categoryId:string;onCategoryChange:(value:string)=>void;subcategoryId:string;onSubcategoryChange:(value:string)=>void;categories:ProductCategoryItem[]};
export default function ProductFilters({query,onQueryChange,categoryId,onCategoryChange,subcategoryId,onSubcategoryChange,categories}:Props){
 const {t,language}=useLanguage();const [subcategories,setSubcategories]=useState<ProductSubcategoryItem[]>([]);
 useEffect(()=>{onSubcategoryChange("");setSubcategories([]);if(categoryId!=="All")categoriesService.subcategories(categoryId).then(setSubcategories).catch(()=>setSubcategories([]));},[categoryId]);
 return <div className="catalog-controls"><label className="catalog-search"><Search size={17}/><input value={query} onChange={e=>onQueryChange(e.target.value)} placeholder={t("Search name, vehicle or seller")} aria-label={t("Search products")}/></label><div className="category-tabs"><button className={categoryId==="All"?"selected":""} onClick={()=>onCategoryChange("All")}>{t("All")}</button>{categories.map(item=><button key={item.id} className={categoryId===item.id?"selected":""} onClick={()=>onCategoryChange(item.id)}>{language==="ar"?item.nameAr:item.nameEn}</button>)}</div>{subcategories.length>0&&<div className="subcategory-tabs"><button className={!subcategoryId?"selected":""} onClick={()=>onSubcategoryChange("")}>{t("All subcategories")}</button>{subcategories.map(item=><button key={item.id} className={subcategoryId===item.id?"selected":""} onClick={()=>onSubcategoryChange(item.id)}>{language==="ar"?item.nameAr:item.nameEn}</button>)}</div>}</div>;
}
