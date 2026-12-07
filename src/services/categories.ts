import {apiRequest} from "./api";
export type ProductCategoryItem={id:string;nameAr:string;nameEn:string;slug:string;descriptionAr:string;descriptionEn:string;appliesTo:string};
export type ProductSubcategoryItem={id:string;categoryId:string;nameAr:string;nameEn:string;slug:string;descriptionAr:string;descriptionEn:string};
export const categoriesService={
 list:()=>apiRequest<{items:ProductCategoryItem[]}>("/categories").then(x=>x.items),
 subcategories:(categoryId:string)=>apiRequest<{items:ProductSubcategoryItem[]}>("/categories/"+encodeURIComponent(categoryId)).then(x=>x.items),
};
