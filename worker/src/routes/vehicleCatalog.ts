import type { Env } from "../index";

const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}});
const fail=(status:number,code:string,message:string)=>json({error:{code,message}},status);
const definitions={
 makes:{table:"catalog_makes",fields:["name_ar","name_en","slug","logo_url","market_scope","source_title","source_url","is_active","sort_order"]},
 models:{table:"catalog_models",fields:["make_id","name_ar","name_en","slug","image_url","market_scope","source_title","source_url","is_active","sort_order"]},
 generations:{table:"catalog_generations",fields:["model_id","name_ar","name_en","slug","year_from","year_to","image_url","market_scope","source_title","source_url","is_active","sort_order"]},
 engines:{table:"catalog_engine_variants",fields:["generation_id","name_ar","name_en","engine_cc","engine_code","fuel_type","transmission","market_scope","year_from","year_to","source_title","source_url","is_active","sort_order"]}
} as const;
type Kind=keyof typeof definitions;
function cookieValue(request:Request){return request.headers.get("Cookie")?.split(";").map(x=>x.trim()).find(x=>x.startsWith("ph_admin_session="))?.slice(17)||null;}
async function digest(value:string){const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value));return [...new Uint8Array(bytes)].map(b=>b.toString(16).padStart(2,"0")).join("");}
async function isAdmin(request:Request,env:Env){
 const token=cookieValue(request);if(!token)return false;
 const row=await env.DB.prepare("SELECT a.id,a.role FROM admin_sessions s JOIN admin_accounts a ON a.id=s.admin_account_id WHERE s.token_hash=? AND s.expires_at>? AND a.status='active'").bind(await digest(token),new Date().toISOString()).first<any>();
 if(!row)return false;
 if(row.role==="super_admin")return true;
 const permission=await env.DB.prepare("SELECT 1 AS allowed FROM admin_account_permissions WHERE admin_account_id=? AND permission_key='catalog.manage'").bind(row.id).first();
 return !!permission;
}
function validKind(value:string):value is Kind{return Object.prototype.hasOwnProperty.call(definitions,value);}
function clean(value:unknown,max=180){return String(value??"").trim().slice(0,max);}
export function matchesVehicleCatalogRoute(path:string,method:string){
 return path.startsWith("/api/vehicle-catalog/")&&method==="GET" ||
   path.startsWith("/api/admin/vehicle-catalog/")&&["POST","PATCH","DELETE"].includes(method);
}
export async function handleVehicleCatalogRoute(request:Request,env:Env):Promise<Response|null>{
 const url=new URL(request.url);if(!matchesVehicleCatalogRoute(url.pathname,request.method))return null;
 if(url.pathname.startsWith("/api/vehicle-catalog/")){
  const kind=url.pathname.split("/").filter(Boolean)[2]||"";
  if(kind==="makes"){
   const rows=await env.DB.prepare("SELECT id,name_ar,name_en,slug,logo_url,market_scope,source_title,source_url FROM catalog_makes WHERE is_active=1 ORDER BY sort_order,name_en").all<any>();
   return json({data:{items:rows.results||[]}});
  }
  if(kind==="models"){
   const makeId=clean(url.searchParams.get("makeId"),128);if(!makeId)return fail(400,"MAKE_REQUIRED","Choose a manufacturer.");
   const rows=await env.DB.prepare("SELECT md.id,md.make_id,md.name_ar,md.name_en,md.slug,md.image_url,md.market_scope FROM catalog_models md JOIN catalog_makes mk ON mk.id=md.make_id WHERE md.make_id=? AND md.is_active=1 AND mk.is_active=1 ORDER BY md.sort_order,md.name_en").bind(makeId).all<any>();
   return json({data:{items:rows.results||[]}});
  }
  if(kind==="generations"){
   const modelId=clean(url.searchParams.get("modelId"),128);if(!modelId)return fail(400,"MODEL_REQUIRED","Choose a model.");
   const rows=await env.DB.prepare("SELECT g.id,g.model_id,g.name_ar,g.name_en,g.slug,g.year_from,g.year_to,g.image_url,g.market_scope FROM catalog_generations g JOIN catalog_models md ON md.id=g.model_id JOIN catalog_makes mk ON mk.id=md.make_id WHERE g.model_id=? AND g.is_active=1 AND md.is_active=1 AND mk.is_active=1 ORDER BY g.sort_order,g.year_from").bind(modelId).all<any>();
   return json({data:{items:rows.results||[]}});
  }
  if(kind==="engines"){
   const generationId=clean(url.searchParams.get("generationId"),128);if(!generationId)return fail(400,"GENERATION_REQUIRED","Choose a model generation.");
   const rows=await env.DB.prepare("SELECT ev.id,ev.generation_id,ev.name_ar,ev.name_en,ev.engine_cc,ev.engine_code,ev.fuel_type,ev.transmission,ev.market_scope,ev.year_from,ev.year_to FROM catalog_engine_variants ev JOIN catalog_generations g ON g.id=ev.generation_id JOIN catalog_models md ON md.id=g.model_id JOIN catalog_makes mk ON mk.id=md.make_id WHERE ev.generation_id=? AND ev.is_active=1 AND g.is_active=1 AND md.is_active=1 AND mk.is_active=1 ORDER BY ev.sort_order,ev.engine_cc,ev.name_en").bind(generationId).all<any>();
   return json({data:{items:rows.results||[]}});
  }
  return fail(404,"CATALOG_NOT_FOUND","Catalogue section was not found.");
 }
 if(!await isAdmin(request,env))return fail(403,"ADMIN_ONLY","Administrator access is required.");
 const parts=url.pathname.split("/").filter(Boolean),kindValue=parts[3]||"";
 if(!validKind(kindValue))return fail(404,"CATALOG_KIND_NOT_FOUND","Choose a valid catalogue section.");
 const def=definitions[kindValue],id=parts[4]||"";
 if(request.method==="DELETE"){
  if(!id)return fail(400,"ID_REQUIRED","A catalogue record ID is required.");
  const result=await env.DB.prepare("UPDATE "+def.table+" SET is_active=0,updated_at=? WHERE id=?").bind(new Date().toISOString(),id).run();
  return result.meta.changes?json({data:{success:true,isActive:false}}):fail(404,"CATALOG_ITEM_NOT_FOUND","Catalogue item was not found.");
 }
 let body:any;try{body=await request.json()}catch{return fail(400,"INVALID_JSON","Request body must be valid JSON.");}
 if(request.method==="POST"){
  const values:any[]=[];
  for(const field of def.fields){
   let value=body[field];
   if(field==="is_active")value=value===undefined?1:(value?1:0);
   else if(field==="market_scope")value=clean(value||"egypt",40);
   else if(field==="fuel_type")value=clean(value||"petrol",30);
   else if(field==="transmission")value=clean(value||"other",30);
   else if(field==="sort_order")value=Number.isFinite(Number(value))?Math.trunc(Number(value)):0;
   else if(field==="year_from"||field==="year_to"||field==="engine_cc")value=value===""||value===undefined?null:Number(value);
   else value=clean(value,field.includes("url")?1000:field.startsWith("name_")?120:180);
   values.push(value??(field==="engine_cc"||field==="year_from"||field==="year_to"?null:""));
  }
  const required=kindValue==="makes"?["name_ar","name_en","slug"]:kindValue==="models"?["make_id","name_ar","name_en","slug"]:kindValue==="generations"?["model_id","name_ar","name_en","slug","year_from","year_to"]:["generation_id","name_en"];
  if(required.some(field=>!body[field]&&body[field]!==0))return fail(422,"REQUIRED_CATALOG_FIELDS","Complete all required catalogue fields.");
  if(kindValue==="generations"&&(Number(body.year_to)<Number(body.year_from)||Number(body.year_from)<1900||Number(body.year_to)>2100))return fail(422,"INVALID_YEAR_RANGE","Enter a valid production year range.");
  if(kindValue==="generations"||kindValue==="engines"){if(!clean(body.source_title,180)||!clean(body.source_url,1000))return fail(422,"SOURCE_REQUIRED","A source title and URL are required for generation and engine data.");try{const source=new URL(String(body.source_url));if(!["http:","https:"].includes(source.protocol))throw new Error();}catch{return fail(422,"INVALID_SOURCE_URL","Enter a valid HTTP or HTTPS source URL.");}}
  const id=crypto.randomUUID(),columns=["id",...def.fields],marks=columns.map(()=>"?").join(",");
  await env.DB.prepare("INSERT INTO "+def.table+"("+columns.join(",")+") VALUES("+marks+")").bind(id,...values).run();
  return json({data:{success:true,id}},201);
 }
 if(request.method==="PATCH"){
  if(!id)return fail(400,"ID_REQUIRED","A catalogue record ID is required.");
  const fields=def.fields.filter(field=>Object.prototype.hasOwnProperty.call(body,field));
  if(!fields.length)return fail(422,"NO_CHANGES","Provide at least one field to update.");
  const assignments=fields.map(field=>field+"=?");const values=fields.map(field=>{
   const value=body[field];
   if(field==="is_active")return value?1:0;
   if(field==="sort_order"||field==="year_from"||field==="year_to"||field==="engine_cc")return value===""||value===null?null:Number(value);
   return clean(value,field.includes("url")?1000:180);
  });
  assignments.push("updated_at=?");values.push(new Date().toISOString(),id);
  const result=await env.DB.prepare("UPDATE "+def.table+" SET "+assignments.join(",")+" WHERE id=?").bind(...values).run();
  return result.meta.changes?json({data:{success:true}}):fail(404,"CATALOG_ITEM_NOT_FOUND","Catalogue item was not found.");
 }
 return fail(405,"METHOD_NOT_ALLOWED","Method not allowed.");
}
