import type { Env } from "../index";
const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}});
const fail=(status:number,code:string,message:string)=>json({error:{code,message}},status);
function cookieValue(request:Request){return request.headers.get("Cookie")?.split(";").map(x=>x.trim()).find(x=>x.startsWith("ph_admin_session="))?.slice(17)||null;}
async function digest(value:string){const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value));return [...new Uint8Array(bytes)].map(b=>b.toString(16).padStart(2,"0")).join("");}
async function isAdmin(request:Request,env:Env){const token=cookieValue(request);if(!token)return false;const row=await env.DB.prepare("SELECT a.id,a.role FROM admin_sessions s JOIN admin_accounts a ON a.id=s.admin_account_id WHERE s.token_hash=? AND s.expires_at>? AND a.status='active'").bind(await digest(token),new Date().toISOString()).first<any>();if(!row)return false;if(row.role==="super_admin")return true;const p=await env.DB.prepare("SELECT 1 FROM admin_account_permissions WHERE admin_account_id=? AND permission_key='catalog.manage'").bind(row.id).first();return !!p;}
const clean=(v:unknown,max=180)=>String(v??"").trim().slice(0,max);
export function matchesCategoriesRoute(path:string,method:string){return path==="/api/categories"&&method==="GET"||path.startsWith("/api/categories/")&&method==="GET"||path.startsWith("/api/admin/product-categories")&&["POST","PATCH","DELETE"].includes(method)||path.startsWith("/api/admin/product-subcategories")&&["POST","PATCH","DELETE"].includes(method);}
export async function handleCategoriesRoute(request:Request,env:Env):Promise<Response|null>{
 const url=new URL(request.url);if(!matchesCategoriesRoute(url.pathname,request.method))return null;
 if(url.pathname==="/api/categories"){
  const rows=await env.DB.prepare("SELECT id,name_ar AS nameAr,name_en AS nameEn,slug,description_ar AS descriptionAr,description_en AS descriptionEn,applies_to AS appliesTo FROM product_categories WHERE is_active=1 ORDER BY sort_order,name_en").all<any>();
  return json({data:{items:rows.results||[]}});
 }
 if(url.pathname.startsWith("/api/categories/")){
  const categoryId=decodeURIComponent(url.pathname.slice("/api/categories/".length));
  if(!categoryId||categoryId.length>128)return fail(400,"INVALID_CATEGORY","Choose a valid category.");
  const rows=await env.DB.prepare("SELECT id,category_id AS categoryId,name_ar AS nameAr,name_en AS nameEn,slug,description_ar AS descriptionAr,description_en AS descriptionEn FROM product_subcategories WHERE category_id=? AND is_active=1 ORDER BY sort_order,name_en").bind(categoryId).all<any>();
  return json({data:{items:rows.results||[]}});
 }
 if(!await isAdmin(request,env))return fail(403,"ADMIN_ONLY","Administrator access is required.");
 const isSub=url.pathname.startsWith("/api/admin/product-subcategories"),base=isSub?"/api/admin/product-subcategories":"/api/admin/product-categories",id=url.pathname.slice(base.length).replace(/^\//,"");
 if(request.method==="DELETE"){
  if(!id)return fail(400,"ID_REQUIRED","A record ID is required.");
  const table=isSub?"product_subcategories":"product_categories",result=await env.DB.prepare("UPDATE "+table+" SET is_active=0,updated_at=? WHERE id=?").bind(new Date().toISOString(),id).run();
  return result.meta.changes?json({data:{success:true}}):fail(404,"CATEGORY_NOT_FOUND","Category was not found.");
 }
 let body:any;try{body=await request.json()}catch{return fail(400,"INVALID_JSON","Request body must be valid JSON.");}
 const fields=isSub?["category_id","name_ar","name_en","slug","description_ar","description_en","sort_order"]:["name_ar","name_en","slug","description_ar","description_en","applies_to","sort_order"];
 const map:any={"categoryId":"category_id","nameAr":"name_ar","nameEn":"name_en","descriptionAr":"description_ar","descriptionEn":"description_en","appliesTo":"applies_to","sortOrder":"sort_order"};
 const values:any={};for(const [key,value] of Object.entries(body)){const col=map[key]||key;if(fields.includes(col))values[col]=col==="sort_order"?Math.trunc(Number(value)||0):clean(value,col.includes("description")?500:col==="slug"?120:160);}
 if(request.method==="POST"){
  const required=isSub?["category_id","name_ar","name_en","slug"]:["name_ar","name_en","slug","applies_to"];
  if(required.some(x=>!values[x]))return fail(422,"REQUIRED_FIELDS","Complete the required category fields.");
  if(!isSub&&!["car_parts","motorcycle_parts","workshop","all"].includes(values.applies_to))return fail(422,"INVALID_SCOPE","Choose a valid category scope.");
  const recordId=crypto.randomUUID(),columns=["id",...fields.filter(x=>values[x]!==undefined)],params=[recordId,...columns.slice(1).map(x=>values[x])];
  await env.DB.prepare("INSERT INTO "+(isSub?"product_subcategories":"product_categories")+"("+columns.join(",")+") VALUES("+columns.map(()=>"?").join(",")+")").bind(...params).run();
  return json({data:{success:true,id:recordId}},201);
 }
 if(!id)return fail(400,"ID_REQUIRED","A record ID is required.");
 const columns=Object.keys(values);if(!columns.length)return fail(422,"NO_CHANGES","Provide fields to update.");
 const result=await env.DB.prepare("UPDATE "+(isSub?"product_subcategories":"product_categories")+" SET "+columns.map(x=>x+"=?").concat(["updated_at=?"]).join(",")+" WHERE id=?").bind(...columns.map(x=>values[x]),new Date().toISOString(),id).run();
 return result.meta.changes?json({data:{success:true}}):fail(404,"CATEGORY_NOT_FOUND","Category was not found.");
}
