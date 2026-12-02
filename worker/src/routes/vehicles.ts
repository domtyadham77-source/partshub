import type { Env } from "../index";

const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}});
const fail=(status:number,code:string,message:string)=>json({error:{code,message}},status);
const now=()=>new Date().toISOString();
function cookieValue(request:Request){return request.headers.get("Cookie")?.split(";").map(x=>x.trim()).find(x=>x.startsWith("ph_session="))?.slice(11)||null;}
async function digest(value:string){const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value));return [...new Uint8Array(bytes)].map(b=>b.toString(16).padStart(2,"0")).join("");}
async function isAdmin(request:Request,env:Env){const token=cookieValue(request);if(!token)return false;const row=await env.DB.prepare("SELECT u.id FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>? AND u.role='admin' AND u.status='active'").bind(await digest(token),now()).first();return Boolean(row);}
const slug=(value:string)=>value.trim().toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,80);
const text=(value:unknown,max=100)=>typeof value==="string"?value.trim().slice(0,max):"";

export function matchesVehiclesRoute(path:string,method:string){
 return (path==="/api/vehicles"&&method==="GET") ||
  (path.startsWith("/api/admin/vehicle-")&&["GET","POST"].includes(method));
}
export async function handleVehiclesRoute(request:Request,env:Env):Promise<Response|null>{
 const url=new URL(request.url),path=url.pathname;
 if(path==="/api/vehicles"&&request.method==="GET"){
  const brandId=url.searchParams.get("brandId"),modelId=url.searchParams.get("modelId");
  if(modelId){
   const rows=await env.DB.prepare("SELECT v.* FROM vehicle_variants v JOIN vehicle_models m ON m.id=v.model_id JOIN vehicle_brands b ON b.id=m.brand_id WHERE v.model_id=? AND v.is_active=1 AND m.is_active=1 AND b.is_active=1 ORDER BY v.sort_order,v.engine_cc").bind(modelId).all<any>();
   return json({data:{items:rows.results||[]}});
  }
  if(brandId){
   const rows=await env.DB.prepare("SELECT id,brand_id,name_ar,name_en,slug,year_from,year_to FROM vehicle_models WHERE brand_id=? AND is_active=1 ORDER BY sort_order,name_en").bind(brandId).all<any>();
   return json({data:{items:rows.results||[]}});
  }
  const rows=await env.DB.prepare("SELECT id,name_ar,name_en,slug,logo_url FROM vehicle_brands WHERE is_active=1 ORDER BY sort_order,name_en").all<any>();
  return json({data:{items:rows.results||[]}});
 }
 if(!path.startsWith("/api/admin/vehicle-"))return null;
 if(!await isAdmin(request,env))return fail(403,"ADMIN_ONLY","Administrator access is required.");
 if(request.method==="GET"){
  if(path==="/api/admin/vehicle-brands"){
   const rows=await env.DB.prepare("SELECT * FROM vehicle_brands ORDER BY sort_order,name_en").all<any>();return json({data:{items:rows.results||[]}});
  }
  if(path==="/api/admin/vehicle-models"){
   const brandId=url.searchParams.get("brandId")||"";
   const rows=await env.DB.prepare("SELECT m.*,b.name_en AS brand_name FROM vehicle_models m JOIN vehicle_brands b ON b.id=m.brand_id WHERE (?='' OR m.brand_id=?) ORDER BY b.sort_order,m.sort_order,m.name_en").bind(brandId,brandId).all<any>();return json({data:{items:rows.results||[]}});
  }
  if(path==="/api/admin/vehicle-variants"){
   const modelId=url.searchParams.get("modelId")||"";
   const rows=await env.DB.prepare("SELECT v.*,m.name_en AS model_name FROM vehicle_variants v JOIN vehicle_models m ON m.id=v.model_id WHERE (?='' OR v.model_id=?) ORDER BY m.name_en,v.engine_cc").bind(modelId,modelId).all<any>();return json({data:{items:rows.results||[]}});
  }
  return fail(404,"NOT_FOUND","Vehicle administration endpoint not found.");
 }
 let body:any;try{body=await request.json();}catch{return fail(400,"INVALID_JSON","Request body must be valid JSON.");}
 if(path==="/api/admin/vehicle-brands"){
  const nameAr=text(body.nameAr),nameEn=text(body.nameEn),brandSlug=slug(text(body.slug)||nameEn);
  if(nameAr.length<2||nameEn.length<2||!brandSlug)return fail(422,"INVALID_BRAND","Enter Arabic and English brand names.");
  const id=crypto.randomUUID();
  try{await env.DB.prepare("INSERT INTO vehicle_brands(id,name_ar,name_en,slug,logo_url,sort_order) VALUES(?,?,?,?,?,?)").bind(id,nameAr,nameEn,brandSlug,text(body.logoUrl,500),Number(body.sortOrder)||0).run();}
  catch{return fail(409,"BRAND_EXISTS","A brand with this slug already exists.");}
  return json({data:{id}},201);
 }
 if(path==="/api/admin/vehicle-models"){
  const brandId=text(body.brandId,80),nameAr=text(body.nameAr),nameEn=text(body.nameEn),modelSlug=slug(text(body.slug)||nameEn);
  if(!brandId||nameAr.length<1||nameEn.length<1||!modelSlug)return fail(422,"INVALID_MODEL","Choose a brand and enter Arabic and English model names.");
  const brand=await env.DB.prepare("SELECT id FROM vehicle_brands WHERE id=?").bind(brandId).first();if(!brand)return fail(404,"BRAND_NOT_FOUND","Vehicle brand was not found.");
  const yearFrom=body.yearFrom?Number(body.yearFrom):null,yearTo=body.yearTo?Number(body.yearTo):null;
  if((yearFrom!==null&&(!Number.isInteger(yearFrom)||yearFrom<1900||yearFrom>2100))||(yearTo!==null&&(!Number.isInteger(yearTo)||yearTo<1900||yearTo>2100))||(yearFrom&&yearTo&&yearTo<yearFrom))return fail(422,"INVALID_YEARS","Check the model year range.");
  const id=crypto.randomUUID();try{await env.DB.prepare("INSERT INTO vehicle_models(id,brand_id,name_ar,name_en,slug,year_from,year_to,sort_order) VALUES(?,?,?,?,?,?,?,?)").bind(id,brandId,nameAr,nameEn,modelSlug,yearFrom,yearTo,Number(body.sortOrder)||0).run();}catch{return fail(409,"MODEL_EXISTS","This model already exists under the selected brand.");}
  return json({data:{id}},201);
 }
 if(path==="/api/admin/vehicle-variants"){
  const modelId=text(body.modelId,80),engineCc=Number(body.engineCc),transmission=text(body.transmission,24),fuelType=text(body.fuelType,24)||"petrol";
  if(!modelId||!Number.isInteger(engineCc)||engineCc<50||engineCc>20000||!["manual","automatic","cvt","dual_clutch","other"].includes(transmission)||!["petrol","diesel","hybrid","electric","other"].includes(fuelType))return fail(422,"INVALID_VARIANT","Enter a valid model, engine capacity, transmission, and fuel type.");
  const model=await env.DB.prepare("SELECT id FROM vehicle_models WHERE id=?").bind(modelId).first();if(!model)return fail(404,"MODEL_NOT_FOUND","Vehicle model was not found.");
  const id=crypto.randomUUID();try{await env.DB.prepare("INSERT INTO vehicle_variants(id,model_id,name_ar,name_en,engine_cc,transmission,fuel_type,sort_order) VALUES(?,?,?,?,?,?,?,?)").bind(id,modelId,text(body.nameAr),text(body.nameEn),engineCc,transmission,fuelType,Number(body.sortOrder)||0).run();}catch{return fail(409,"VARIANT_EXISTS","This engine and transmission combination already exists.");}
  return json({data:{id}},201);
 }
 if(path==="/api/admin/vehicle-brands/disable"||path==="/api/admin/vehicle-models/disable"||path==="/api/admin/vehicle-variants/disable"){
  const id=text(body.id,80);if(!id)return fail(422,"ID_REQUIRED","A record ID is required.");
  const table=path.includes("brands")?"vehicle_brands":path.includes("models")?"vehicle_models":"vehicle_variants";
  const result=await env.DB.prepare("UPDATE "+table+" SET is_active=0,updated_at=? WHERE id=?").bind(now(),id).run();
  if(!result.meta.changes)return fail(404,"NOT_FOUND","Vehicle record was not found.");
  return json({data:{success:true}});
 }
 return fail(404,"NOT_FOUND","Vehicle administration endpoint not found.");
}
