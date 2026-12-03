import { apiRequest } from "./api";
export type VehicleEngineOption={id:string;cc:number;transmissions:("automatic"|"manual")[]};
export type VehicleModel={id:string;name:string;nameAr:string;engineOptions:VehicleEngineOption[]};
export type VehicleBrand={id:string;name:string;nameAr:string;imageUrl:string;models:VehicleModel[]};
export type VehicleCatalog={brands:VehicleBrand[]};
export const vehicleCatalogService={
 get:()=>apiRequest<VehicleCatalog>("/vehicle-catalog"),
 save:(catalog:VehicleCatalog)=>apiRequest<{success:true}>("/admin/vehicle-catalog",{method:"POST",body:catalog})
};
