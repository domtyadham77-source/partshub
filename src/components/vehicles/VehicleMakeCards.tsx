import {useEffect,useState} from "react";
import {Link} from "react-router-dom";
import {ArrowUpRight} from "lucide-react";
import {useLanguage} from "../../contexts/LanguageContext";
import {vehicleCatalogService,type CatalogMake} from "../../services/vehicleCatalog";
const photos:Record<string,string>={
 chevrolet:"https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1000&q=85",
 hyundai:"https://images.unsplash.com/photo-1494976388531-d1058494cdd8?auto=format&fit=crop&w=1000&q=85",
 "mercedes-benz":"https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=1000&q=85",
 opel:"https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?auto=format&fit=crop&w=1000&q=85",
 kia:"https://images.unsplash.com/photo-1494976388531-d1058494cdd8?auto=format&fit=crop&w=1000&q=85",
 nissan:"https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=1000&q=85",
 toyota:"https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?auto=format&fit=crop&w=1000&q=85"
};
export default function VehicleMakeCards({compact=false,makes:providedMakes}:{compact?:boolean;makes?:CatalogMake[]}){
 const {t,language}=useLanguage();const [loadedMakes,setLoadedMakes]=useState<CatalogMake[]>([]);
 const makes=providedMakes??loadedMakes;
 useEffect(()=>{if(!providedMakes)vehicleCatalogService.makes().then(setLoadedMakes).catch(()=>setLoadedMakes([]));},[providedMakes]);
 if(!makes.length)return <div className="vehicle-catalog-empty">{t("Vehicle manufacturers are being prepared. Please check back soon.")}</div>;
 return <div className={`vehicle-card-grid make-card-grid ${compact?"make-card-grid-compact":""}`}>
  {makes.map((make,index)=>{
   const image=make.logo_url||photos[make.slug]||photos.hyundai;
   return <Link key={make.id} data-scroll-reveal className="vehicle-card make-card" to={"/cars?make="+encodeURIComponent(make.slug)}>
    <img src={image} alt={(language==="ar"?make.name_ar:make.name_en)+" representative vehicle"} loading="lazy"/>
    <span className="vehicle-card-shade"/>
    <span className="vehicle-card-copy"><small>{String(index+1).padStart(2,"0")} / {t("MANUFACTURER")}</small><strong>{language==="ar"?make.name_ar:make.name_en}</strong><em>{t("Browse models and generations")}</em></span>
    <ArrowUpRight className="vehicle-card-arrow" size={20}/>
   </Link>;
  })}
 </div>;
}
