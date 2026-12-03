import type { Env } from "../index";

export type VehicleEngineOption={id:string;cc:number;transmissions:("automatic"|"manual")[]};
export type VehicleModel={id:string;name:string;nameAr:string;engineOptions:VehicleEngineOption[]};
export type VehicleBrand={id:string;name:string;nameAr:string;imageUrl:string;models:VehicleModel[]};
export type VehicleCatalog={brands:VehicleBrand[]};

const names:[string,string,string][]=[
 ["alfa-romeo","Alfa Romeo","ألفا روميو"],["audi","Audi","أودي"],["bmw","BMW","بي إم دبليو"],["baic","BAIC","بايك"],["citroen","Citroën","سيتروين"],["cupra","CUPRA","كوبرا"],["dacia","Dacia","داسيا"],["ds-automobiles","DS Automobiles","دي إس"],["fiat","Fiat","فيات"],["ford","Ford","فورد"],["honda","Honda","هوندا"],["hyundai","Hyundai","هيونداي"],["jaguar","Jaguar","جاجوار"],["jeep","Jeep","جيب"],["kgm","KGM","كي جي إم"],["kia","Kia","كيا"],["lexus","Lexus","لكزس"],["mazda","Mazda","مازدا"],["mercedes-benz","Mercedes-Benz","مرسيدس بنز"],["mg","MG","إم جي"],["mini","MINI","ميني"],["mitsubishi","Mitsubishi","ميتسوبيشي"],["nissan","Nissan","نيسان"],["opel","Opel","أوبل"],["peugeot","Peugeot","بيجو"],["proton","Proton","بروتون"],["renault","Renault","رينو"],["seat","SEAT","سيات"],["skoda","Škoda","سكودا"],["subaru","Subaru","سوبارو"],["suzuki","Suzuki","سوزوكي"],["toyota","Toyota","تويوتا"],["volkswagen","Volkswagen","فولكس فاجن"],["volvo","Volvo","فولفو"],["xiaomi","Xiaomi","شاومي"]
];
const starterModels:Record<string,VehicleModel[]> = {
 "hyundai":[{id:"hyundai-accent",name:"Accent",nameAr:"أكسنت",engineOptions:[{id:"accent-1600",cc:1600,transmissions:["automatic","manual"]}]},{id:"hyundai-elantra",name:"Elantra",nameAr:"إلنترا",engineOptions:[{id:"elantra-1600",cc:1600,transmissions:["automatic","manual"]},{id:"elantra-2000",cc:2000,transmissions:["automatic"]}]},{id:"hyundai-tucson",name:"Tucson",nameAr:"توسان",engineOptions:[{id:"tucson-1600",cc:1600,transmissions:["automatic"]},{id:"tucson-2000",cc:2000,transmissions:["automatic"]}]}],
 "kia":[{id:"kia-cerato",name:"Cerato",nameAr:"سيراتو",engineOptions:[{id:"cerato-1600",cc:1600,transmissions:["automatic","manual"]}]},{id:"kia-sportage",name:"Sportage",nameAr:"سبورتاج",engineOptions:[{id:"sportage-1600",cc:1600,transmissions:["automatic"]},{id:"sportage-2000",cc:2000,transmissions:["automatic"]}]}],
 "toyota":[{id:"toyota-corolla",name:"Corolla",nameAr:"كورولا",engineOptions:[{id:"corolla-1600",cc:1600,transmissions:["automatic","manual"]},{id:"corolla-1800",cc:1800,transmissions:["automatic"]}]},{id:"toyota-yaris",name:"Yaris",nameAr:"ياريس",engineOptions:[{id:"yaris-1500",cc:1500,transmissions:["automatic"]}]}],
 "nissan":[{id:"nissan-sunny",name:"Sunny",nameAr:"صني",engineOptions:[{id:"sunny-1500",cc:1500,transmissions:["automatic","manual"]}]},{id:"nissan-qashqai",name:"Qashqai",nameAr:"قشقاي",engineOptions:[{id:"qashqai-1300",cc:1300,transmissions:["automatic"]}]}],
 "chevrolet":[{id:"chevrolet-optra",name:"Optra",nameAr:"أوبترا",engineOptions:[{id:"optra-1500",cc:1500,transmissions:["automatic","manual"]},{id:"optra-1600",cc:1600,transmissions:["automatic"]}]}],
 "peugeot":[{id:"peugeot-301",name:"301",nameAr:"301",engineOptions:[{id:"301-1600",cc:1600,transmissions:["automatic","manual"]}]},{id:"peugeot-3008",name:"3008",nameAr:"3008",engineOptions:[{id:"3008-1600",cc:1600,transmissions:["automatic"]}]}],
 "mg":[{id:"mg-5",name:"MG 5",nameAr:"إم جي 5",engineOptions:[{id:"mg5-1500",cc:1500,transmissions:["automatic"]}]},{id:"mg-zs",name:"ZS",nameAr:"ZS",engineOptions:[{id:"mgzs-1500",cc:1500,transmissions:["automatic"]}]}]
};
export const DEFAULT_VEHICLE_CATALOG:VehicleCatalog={brands:names.map(([id,name,nameAr])=>({id,name,nameAr,imageUrl:"",models:starterModels[id]||[]}))};
const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}});
export function matchesVehicleCatalogRoute(path:string,method:string){return path==="/api/vehicle-catalog"&&method==="GET";}
export async function handleVehicleCatalogRoute(request:Request,env:Env):Promise<Response|null>{
 if(!matchesVehicleCatalogRoute(new URL(request.url).pathname,request.method))return null;
 const row=await env.DB.prepare("SELECT setting_value FROM app_settings WHERE setting_key='vehicle_catalog'").first<{setting_value:string}>();
 if(!row?.setting_value)return json({data:DEFAULT_VEHICLE_CATALOG});
 try{const value=JSON.parse(row.setting_value) as VehicleCatalog;if(!value||!Array.isArray(value.brands))return json({data:DEFAULT_VEHICLE_CATALOG});return json({data:value});}
 catch{return json({data:DEFAULT_VEHICLE_CATALOG});}
}
