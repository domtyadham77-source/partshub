import {Link} from "react-router-dom";
import {ArrowUpRight} from "lucide-react";
import {useLanguage} from "../../contexts/LanguageContext";
import {vehicleCatalog} from "../../data/vehicleCatalog";

const logos: Record<string,string> = {
  "hyundai": "/brand-logos/hyundai.png",
  "kia": "/brand-logos/kia.png",
  "nissan": "/brand-logos/nissan.png",
  "toyota": "/brand-logos/toyota.png",
  "mitsubishi": "/brand-logos/mitsubishi.png",
  "renault": "/brand-logos/renault.png",
  "peugeot": "/brand-logos/peugeot.png",
  "fiat": "/brand-logos/fiat.png",
  "opel": "/brand-logos/opel.png",
  "suzuki": "/brand-logos/suzuki.png",
  "skoda": "/brand-logos/skoda.png",
  "volkswagen": "/brand-logos/volkswagen.png",
  "mg": "/brand-logos/mg.png",
  "mercedes-benz": "/brand-logos/mercedes-benz.png",
  "honda": "/brand-logos/honda.png",
  "bmw": "/brand-logos/bmw.png",
  "audi": "/brand-logos/audi.png",
  "volvo": "/brand-logos/volvo.png",
  "ford": "/brand-logos/ford.png",
  "mazda": "/brand-logos/mazda.png",
  "jeep": "/brand-logos/jeep.png",
  "citroen": "/brand-logos/citroen.png",
  "seat": "/brand-logos/seat.png",
  "mini": "/brand-logos/mini.png",
  "lexus": "/brand-logos/lexus.png",
  "alfa-romeo": "/brand-logos/alfa-romeo.png",
  "baic": "/brand-logos/BAIC.png",
  "cupra": "/brand-logos/cupra.png",
  "ds-automobiles": "/brand-logos/ds-automobiles.png",
  "kgm": "/brand-logos/kgm.png",
  "proton": "/brand-logos/proton.png",
  "subaru": "/brand-logos/subaru.png",
  "xiaomi": "/brand-logos/xiaomi.png"
};

const fallbackPhotos: Record<string,string> = {
  "chevrolet": "https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1000&q=85",
  "chery": "https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?auto=format&fit=crop&w=1000&q=85",
  "geely": "https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1000&q=85",
  "byd": "https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=1000&q=85",
  "jac": "https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=1000&q=85",
  "isuzu": "https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=1000&q=85"
};

const extraMakes = [
  {id:"chevrolet",name:"Chevrolet"},{id:"hyundai",name:"Hyundai"},{id:"kia",name:"Kia"},{id:"nissan",name:"Nissan"},
  {id:"toyota",name:"Toyota"},{id:"mitsubishi",name:"Mitsubishi"},{id:"renault",name:"Renault"},{id:"peugeot",name:"Peugeot"},
  {id:"fiat",name:"Fiat"},{id:"opel",name:"Opel"},{id:"suzuki",name:"Suzuki"},{id:"skoda",name:"Škoda"},
  {id:"volkswagen",name:"Volkswagen"},{id:"mg",name:"MG"},{id:"chery",name:"Chery"},{id:"geely",name:"Geely"},
  {id:"byd",name:"BYD"},{id:"jac",name:"JAC"},{id:"isuzu",name:"Isuzu"},{id:"mercedes-benz",name:"Mercedes-Benz"}
];

export default function VehicleMakeCards({compact=false}:{compact?:boolean}) {
  const {t}=useLanguage();
  return <div className={`vehicle-card-grid make-card-grid ${compact?"make-card-grid-compact":""}`}>
    {extraMakes.map((make,index)=>{
      const logo=logos[make.id];
      const hasModels=!!vehicleCatalog.find(x=>x.id===make.id)?.models.length;
      return <Link key={make.id} data-scroll-reveal className={`vehicle-card make-card make-logo-card ${logo?"has-brand-logo":"has-fallback-photo"}`} to={`/cars?make=${make.id}`}>
        <img src={logo || fallbackPhotos[make.id] || fallbackPhotos.chevrolet} alt={t(make.name)+" logo"} loading="lazy"/>
        <span className="vehicle-card-copy"><small>{String(index+1).padStart(2,"0")} / {t("MANUFACTURER")}</small><strong>{t(make.name)}</strong><em>{hasModels?t("Choose a model and year"):t("Verified vehicle data coming soon")}</em></span>
        <ArrowUpRight className="vehicle-card-arrow" size={20}/>
      </Link>;
    })}
  </div>;
}
