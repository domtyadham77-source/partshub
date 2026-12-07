import type { Env } from "../index";
const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}});
export function matchesCategoriesRoute(path:string,method:string){return path==="/api/categories"&&method==="GET"||path.startsWith("/api/categories/")&&method==="GET";}
export async function handleCategoriesRoute(request:Request,env:Env):Promise<Response|null>{
 const url=new URL(request.url);if(!matchesCategoriesRoute(url.pathname,request.method))return null;
 if(url.pathname==="/api/categories"){
  const rows=await env.DB.prepare("SELECT id,name_ar AS nameAr,name_en AS nameEn,slug,description_ar AS descriptionAr,description_en AS descriptionEn,applies_to AS appliesTo FROM product_categories WHERE is_active=1 ORDER BY sort_order,name_en").all<any>();
  return json({data:{items:rows.results||[]}});
 }
 const categoryId=decodeURIComponent(url.pathname.slice("/api/categories/".length));
 if(!categoryId||categoryId.length>128)return json({error:{code:"INVALID_CATEGORY",message:"Choose a valid category."}},400);
 const rows=await env.DB.prepare("SELECT id,category_id AS categoryId,name_ar AS nameAr,name_en AS nameEn,slug,description_ar AS descriptionAr,description_en AS descriptionEn FROM product_subcategories WHERE category_id=? AND is_active=1 ORDER BY sort_order,name_en").bind(categoryId).all<any>();
 return json({data:{items:rows.results||[]}});
}
