import { apiRequest } from "./api";

export type CatalogMake={id:string;name_ar:string;name_en:string;slug:string;logo_url:string;market_scope:string};
export type CatalogModel={id:string;make_id:string;name_ar:string;name_en:string;slug:string;image_url:string;market_scope:string};
export type CatalogGeneration={id:string;model_id:string;name_ar:string;name_en:string;slug:string;year_from:number;year_to:number;image_url:string;market_scope:string};
export type CatalogEngine={id:string;generation_id:string;name_ar:string;name_en:string;engine_cc:number|null;engine_code:string;fuel_type:string;transmission:string;year_from:number|null;year_to:number|null};
export const vehicleCatalogService={
 makes:()=>apiRequest<{items:CatalogMake[]}>("/vehicle-catalog/makes").then(x=>x.items),
 models:(makeId:string)=>apiRequest<{items:CatalogModel[]}>(`/vehicle-catalog/models?makeId=${encodeURIComponent(makeId)}`).then(x=>x.items),
 generations:(modelId:string)=>apiRequest<{items:CatalogGeneration[]}>(`/vehicle-catalog/generations?modelId=${encodeURIComponent(modelId)}`).then(x=>x.items),
 engines:(generationId:string)=>apiRequest<{items:CatalogEngine[]}>(`/vehicle-catalog/engines?generationId=${encodeURIComponent(generationId)}`).then(x=>x.items),
};
