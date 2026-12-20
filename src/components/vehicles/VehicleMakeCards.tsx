import {Link} from "react-router-dom";
import {ArrowUpRight} from "lucide-react";
import {useLanguage} from "../../contexts/LanguageContext";
import {vehicleCatalog} from "../../data/vehicleCatalog";

const logoFiles:Record<string,string>={
 "hyundai":"hyundai.png",
 "kia":"kia.png",
 "nissan":"nissan.png",
 "toyota":"toyota.png",
 "mitsubishi":"mitsubishi.png",
 "renault":"renault.png",
 "peugeot":"peugeot.png",
 "fiat":"fiat.png",
 "opel":"opel.png",
 "suzuki":"suzuki.png",
 "skoda":"skoda.png",
 "volkswagen":"volkswagen.png",
 "mg":"mg.png",
 "mercedes-benz":"mercedes-benz.png"
};
const extraMakes=[
 {id:"chevrolet",name:"Chevrolet"},{id:"hyundai",name:"Hyundai"},{id:"kia",name:"Kia"},{id:"nissan",name:"Nissan"},
 {id:"toyota",name:"Toyota"},{id:"mitsubishi",name:"Mitsubishi"},{id:"renault",name:"Renault"},{id:"peugeot",name:"Peugeot"},
 {id:"fiat",name:"Fiat"},{id:"opel",name:"Opel"},{id:"suzuki",name:"Suzuki"},{id:"skoda",name:"Škoda"},
 {id:"volkswagen",name:"Volkswagen"},{id:"mg",name:"MG"},{id:"chery",name:"Chery"},{id:"geely",name:"Geely"},
 {id:"byd",name:"BYD"},{id:"jac",name:"JAC"},{id:"isuzu",name:"Isuzu"},{id:"mercedes-benz",name:"Mercedes-Benz"}
];

export default function VehicleMakeCards({compact=false}:{compact?:boolean}){
 const {t}=useLanguage();
 return <div className={`vehicle-card-grid make-card-grid ${compact?"make-card-grid-compact":""}`}>
  {extraMakes.map((make,index)=>{
   const logo=logoFiles[make.id];
   const hasModels=!!vehicleCatalog.find(x=>x.id===make.id)?.models.length;
   return <Link key={make.id} data-scroll-reveal className={`vehicle-card make-card ${logo?"make-card--logo":"make-card--fallback"}`} to={`/cars?make=${make.id}`}>
    {logo?<span className="brand-logo-stage"><img src={`/brand-logos/${logo}`} alt={t(make.name)+ " logo"} loading="lazy"/></span>:<span className="brand-logo-stage brand-logo-fallback" aria-label={t(make.name)+ " logo unavailable"}>{make.name.slice(0,1)}</span>}
    <span className="vehicle-card-shade"/>
    <span className="vehicle-card-copy"><small>{String(index+1).padStart(2,"0")} / {t("MANUFACTURER")}</small><strong>{t(make.name)}</strong><em>{hasModels?t("Choose a model and year"):t("Verified vehicle data coming soon")}</em></span>
    <ArrowUpRight className="vehicle-card-arrow" size={20}/>
   </Link>;
  })}
 </div>;
}
