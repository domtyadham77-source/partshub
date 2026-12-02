import { apiRequest } from "./api";

export type VehicleBrand={id:string;name_ar:string;name_en:string;slug:string;logo_url:string;is_active:number;sort_order:number};
export type VehicleModel={id:string;brand_id:string;name_ar:string;name_en:string;slug:string;year_from:number|null;year_to:number|null;is_active:number;brand_name?:string};
export type VehicleVariant={id:string;model_id:string;name_ar:string;name_en:string;engine_cc:number;transmission:string;fuel_type:string;is_active:number};
export const vehiclesService={
 brands:()=>apiRequest<{items:VehicleBrand[]}>("/admin/vehicle-brands"),
 models:(brandId="")=>apiRequest<{items:VehicleModel[]}>(`/admin/vehicle-models?brandId=${encodeURIComponent(brandId)}`),
 variants:(modelId="")=>apiRequest<{items:VehicleVariant[]}>(`/admin/vehicle-variants?modelId=${encodeURIComponent(modelId)}`),
 createBrand:(body:{nameAr:string;nameEn:string;slug?:string})=>apiRequest<{id:string}>("/admin/vehicle-brands",{method:"POST",body}),
 createModel:(body:{brandId:string;nameAr:string;nameEn:string;yearFrom?:number;yearTo?:number})=>apiRequest<{id:string}>("/admin/vehicle-models",{method:"POST",body}),
 createVariant:(body:{modelId:string;engineCc:number;transmission:string;fuelType:string;nameAr?:string;nameEn?:string})=>apiRequest<{id:string}>("/admin/vehicle-variants",{method:"POST",body}),
 disable:(kind:"brands"|"models"|"variants",id:string)=>apiRequest<{success:boolean}>(`/admin/vehicle-${kind}/disable`,{method:"POST",body:{id}})
};
