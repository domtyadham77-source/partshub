import type { Env } from "../index";
type User={id:string;fullName:string;email:string;phone:string|null;role:"customer"|"merchant"|"admin";status:"active"|"pending"|"suspended";createdAt:string};
type MerchantRow={id:string;user_id:string;store_name:string;description:string;contact_phone:string|null;status:string;business_type:string;city:string;area:string;address_line:string};
const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}});
const fail=(status:number,code:string,message:string)=>json({error:{code,message}},status);
function cookieValue(request:Request){return request.headers.get("Cookie")?.split(";").map(x=>x.trim()).find(x=>x.startsWith("ph_session="))?.slice(11)||null;}
async function digest(value:string){const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value));return [...new Uint8Array(bytes)].map(b=>b.toString(16).padStart(2,"0")).join("");}
async function readUser(request:Request,env:Env):Promise<User|null>{const token=cookieValue(request);if(!token)return null;const row=await env.DB.prepare("SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>? AND u.status!='suspended'").bind(await digest(token),new Date().toISOString()).first<any>();return row?{id:row.id,fullName:row.full_name,email:row.email,phone:row.phone,role:row.role,status:row.status,createdAt:row.created_at}:null;}
function randomToken(bytes=32){const data=new Uint8Array(bytes);crypto.getRandomValues(data);return [...data].map(b=>b.toString(16).padStart(2,"0")).join("");}
function publicProduct(row:any){return{id:row.id,name:row.name,category:row.category,categoryId:row.category_id||"",subcategoryId:row.subcategory_id||null,fitment:row.fitment,sku:row.sku,oemPartNumber:row.oem_part_number||"",weightGrams:row.weight_grams||0,lengthMm:row.length_mm||0,widthMm:row.width_mm||0,heightMm:row.height_mm||0,fitmentType:row.fitment_type||"vehicle_specific",description:row.description,pricePiasters:row.price_piasters,stockQuantity:row.stock_quantity,status:row.status,seller:row.store_name,imageUrl:row.image_id?"/api/images/"+row.image_id:null,createdAt:row.created_at};}
function isRestrictedAssembly(name:string,description:string){
 const value=(name+" "+description).toLowerCase();
 return /\b(?:complete|full)\s+(?:engine|motor|gearbox|transmission)\b|\b(?:engine|motor|gearbox|transmission)\s+assembly\b|\b(?:gearbox|transmission)\s+complete\b/.test(value)
  || /(موتور|محرك)\s*(كامل|تجميع كامل)|(فتيس|ناقل حركة)\s*(كامل|تجميع كامل)/.test(value);
}
async function createNotification(env:Env,userId:string,title:string,message:string,type:"info"|"success"|"warning"="info",createdBy:string|null=null){try{await env.DB.prepare("INSERT INTO notifications(id,user_id,created_by,title,message,type) VALUES(?,?,?,?,?,?)").bind(crypto.randomUUID(),userId,createdBy,title,message,type).run();}catch{/* Notification failures must not block the primary action. */}}
async function merchantFor(request:Request,env:Env,allowPending=false){const user=await readUser(request,env);if(!user)return{error:fail(401,"UNAUTHENTICATED","Sign in to continue.")};if(user.role!=="merchant")return{error:fail(403,"MERCHANT_ONLY","A merchant account is required.")};const merchant=await env.DB.prepare("SELECT * FROM merchant_profiles WHERE user_id=?").bind(user.id).first<MerchantRow>();if(!merchant)return{error:fail(404,"MERCHANT_PROFILE_MISSING","Merchant profile was not found.")};if(merchant.status!=="active"&&!allowPending)return{error:fail(403,"MERCHANT_NOT_APPROVED","Your seller account must be approved before managing listings.")};return{user,merchant};}
export function matchesMerchantRoute(path:string,method:string){return path.startsWith("/api/merchant/")&&(method==="GET"||method==="POST"||method==="PATCH"||method==="DELETE");}
export async function handleMerchantRoute(request:Request,env:Env):Promise<Response|null>{const url=new URL(request.url);if(!matchesMerchantRoute(url.pathname,request.method))return null;
if(url.pathname.startsWith("/api/merchant/")){
  const isProfile=url.pathname==="/api/merchant/profile";
  const context=await merchantFor(request,env,isProfile&&(request.method==="GET"||request.method==="PATCH"));
  if(context.error)return context.error;
  const merchant=context.merchant;
  if(isProfile&&request.method==="GET")return json({data:{merchant:{id:merchant.id,storeName:merchant.store_name,description:merchant.description,contactPhone:merchant.contact_phone,status:merchant.status,businessType:merchant.business_type,city:merchant.city,area:merchant.area,addressLine:merchant.address_line}}});
  if(isProfile&&request.method==="PATCH"){
   let body:any;try{body=await request.json()}catch{return fail(400,"INVALID_JSON","Request body must be valid JSON.");}
   const storeName=String(body.storeName??merchant.store_name).trim(),description=String(body.description??merchant.description).trim(),phone=String(body.contactPhone??merchant.contact_phone??"").trim()||null,businessType=String(body.businessType??merchant.business_type),city=String(body.city??merchant.city).trim(),area=String(body.area??merchant.area).trim(),addressLine=String(body.addressLine??merchant.address_line).trim();
   if(storeName.length<2||storeName.length>100||description.length>1000||(phone&&phone.length>30)||!["parts_store","garage","maintenance_center","motorcycle_workshop"].includes(businessType)||city.length>80||area.length>100||addressLine.length>250)return fail(422,"INVALID_PROFILE","Check your store name, business type, description, and address.");
   await env.DB.prepare("UPDATE merchant_profiles SET store_name=?,description=?,contact_phone=?,business_type=?,city=?,area=?,address_line=?,updated_at=? WHERE id=?").bind(storeName,description,phone,businessType,city,area,addressLine,new Date().toISOString(),merchant.id).run();
   return json({data:{success:true}});
  }

  if(url.pathname==="/api/merchant/orders"&&request.method==="GET"){
   const rows=await env.DB.prepare("SELECT o.*,u.full_name AS customer_name FROM orders o JOIN users u ON u.id=o.customer_id WHERE o.merchant_id=? ORDER BY o.created_at DESC LIMIT 100").bind(merchant.id).all<any>();return json({data:{items:rows.results||[]}});
  }
  const orderSegments=url.pathname.split("/").filter(Boolean);
  if(orderSegments.length===4&&orderSegments[0]==="api"&&orderSegments[1]==="merchant"&&orderSegments[2]==="orders"&&request.method==="POST"){
   const orderId=orderSegments[3];let body:any;try{body=await request.json()}catch{return fail(400,"INVALID_JSON","Request body must be valid JSON.");}
   const next=String(body.status||"");if(!["accepted","rejected","processing","shipped","delivered"].includes(next))return fail(422,"INVALID_ORDER_STATUS","Choose a valid order status.");
   const order=await env.DB.prepare("SELECT * FROM orders WHERE id=? AND merchant_id=?").bind(orderId,merchant.id).first<any>();if(!order)return fail(404,"ORDER_NOT_FOUND","Order was not found.");
   const allowed:Record<string,string[]>={pending:["accepted","rejected"],accepted:["processing"],processing:["shipped"],shipped:["delivered"]};if(!allowed[order.status]?.includes(next))return fail(409,"INVALID_ORDER_TRANSITION","This order cannot move to that status.");
   const reservedItems:Array<{id:string;quantity:number}>=[];
   if(next==="accepted"){
    const items=await env.DB.prepare("SELECT product_id,quantity FROM order_items WHERE order_id=?").bind(orderId).all<any>();
    for(const item of items.results||[]){const result=await env.DB.prepare("UPDATE products SET stock_quantity=stock_quantity-?,updated_at=? WHERE id=? AND stock_quantity>=? AND status='active'").bind(item.quantity,new Date().toISOString(),item.product_id,item.quantity).run();if(!result.meta.changes){for(const previous of reservedItems)await env.DB.prepare("UPDATE products SET stock_quantity=stock_quantity+? WHERE id=?").bind(previous.quantity,previous.id).run();return fail(409,"INSUFFICIENT_STOCK","Stock changed before this order could be accepted.");}reservedItems.push({id:item.product_id,quantity:item.quantity});}
   }
   const result=await env.DB.prepare("UPDATE orders SET status=?,updated_at=? WHERE id=? AND merchant_id=? AND status=?").bind(next,new Date().toISOString(),orderId,merchant.id,order.status).run();
   if(!result.meta.changes){for(const reserved of reservedItems)await env.DB.prepare("UPDATE products SET stock_quantity=stock_quantity+? WHERE id=?").bind(reserved.quantity,reserved.id).run();return fail(409,"ORDER_UPDATED","This order was updated by another request. Refresh and try again.");}
   await createNotification(env,order.customer_id,"Order status updated",`Your order ${order.order_number} is now ${next.replace("_"," ")}.`,next==="rejected"?"warning":"success",merchant.user_id);return json({data:{success:true,status:next}});
  }

  const imageSegments=url.pathname.split("/").filter(Boolean);
  if(imageSegments.length===5&&imageSegments[0]==="api"&&imageSegments[1]==="merchant"&&imageSegments[2]==="products"&&imageSegments[4]==="image"&&request.method==="POST"){
   const productId=imageSegments[3],owned=await env.DB.prepare("SELECT id FROM products WHERE id=? AND merchant_id=?").bind(productId,merchant.id).first();if(!owned)return fail(404,"PRODUCT_NOT_FOUND","Product listing was not found.");
   let form:FormData;try{form=await request.formData()}catch{return fail(400,"INVALID_FORM","Upload a valid image file.");}
   const file=form.get("image");if(!(file instanceof File))return fail(422,"IMAGE_REQUIRED","Choose an image to upload.");
   if(!["image/jpeg","image/png","image/webp"].includes(file.type))return fail(422,"INVALID_IMAGE_TYPE","Only JPG, PNG, and WebP images are supported.");
   if(file.size<1||file.size>1000000)return fail(413,"IMAGE_TOO_LARGE","Edited images must be 1 MB or smaller.");
   const id=crypto.randomUUID(),bytes=new Uint8Array(await file.arrayBuffer());
   const order=await env.DB.prepare("SELECT COALESCE(MAX(sort_order),-1)+1 AS next FROM product_images WHERE product_id=?").bind(productId).first<any>();
   await env.DB.prepare("INSERT INTO product_images(id,product_id,content_type,byte_size,image_data,sort_order) VALUES(?,?,?,?,?,?)").bind(id,productId,file.type,file.size,bytes,Number(order?.next)||0).run();
   return json({data:{imageUrl:"/api/images/"+id}},201);
  }
  if(url.pathname==="/api/merchant/products"&&request.method==="GET"){
   const rows=await env.DB.prepare("SELECT p.*,m.store_name,(SELECT id FROM product_images WHERE product_id=p.id ORDER BY sort_order,id LIMIT 1) AS image_id FROM products p JOIN merchant_profiles m ON m.id=p.merchant_id WHERE p.merchant_id=? ORDER BY p.created_at DESC LIMIT 100").bind(merchant.id).all<any>();
   const items=await Promise.all((rows.results||[]).map(async(row:any)=>{const fitment=await env.DB.prepare("SELECT generation_id,engine_variant_id FROM product_vehicle_fitments WHERE product_id=? AND verification_status<>'incompatible' ORDER BY created_at LIMIT 1").bind(row.id).first<any>();return{...publicProduct(row),generationId:fitment?.generation_id||"",engineVariantId:fitment?.engine_variant_id||""};}));
   return json({data:{items}});
  }
  if(url.pathname==="/api/merchant/products"&&request.method==="POST"){
   let body:any;try{body=await request.json()}catch{return fail(400,"INVALID_JSON","Request body must be valid JSON.");}
   const name=String(body.name||"").trim(),category=String(body.category||""),categoryId=String(body.categoryId||"").trim(),subcategoryId=String(body.subcategoryId||"").trim(),fitment=String(body.fitment||"").trim(),description=String(body.description||"").trim(),oemPartNumber=String(body.oemPartNumber||"").trim(),price=Number(body.pricePiasters),stock=Number(body.stockQuantity??0),weight=Number(body.weightGrams),length=Number(body.lengthMm),width=Number(body.widthMm),height=Number(body.heightMm),fitmentType=String(body.fitmentType||"vehicle_specific"),generationId=String(body.generationId||"").trim(),engineVariantId=String(body.engineVariantId||"").trim();
   if(price>2000000)return fail(422,"PRICE_LIMIT_EXCEEDED","The maximum allowed listing price is EGP 20,000 because of the current shipping service limits.");
   if(isRestrictedAssembly(name,description))return fail(422,"RESTRICTED_PRODUCT_TYPE","Complete engines, complete gearboxes, and workshop-level assemblies cannot be listed on the current shipping service.");
   if(name.length<3||name.length>140||!["car_parts","motorcycle_parts","workshop"].includes(category)||fitment.length>160||description.length>3000||oemPartNumber.length<2||oemPartNumber.length>100||!Number.isSafeInteger(price)||price<1||!Number.isSafeInteger(stock)||stock<0||stock>1000000||![weight,length,width,height].every(v=>Number.isSafeInteger(v)&&v>0&&v<=1000000)||!["vehicle_specific","universal","not_applicable"].includes(fitmentType)||(category==="workshop"&&fitmentType==="vehicle_specific"))return fail(422,"INVALID_PRODUCT","Enter valid product details, OEM number, compatibility type, price, stock, weight, and dimensions.");
   const categoryRecord=categoryId?await env.DB.prepare("SELECT id,applies_to FROM product_categories WHERE id=? AND is_active=1").bind(categoryId).first<any>():null;
   if(!categoryRecord)return fail(422,"PRODUCT_CATEGORY_REQUIRED","Choose an active product category.");
   if(categoryRecord.applies_to!=="all"&&categoryRecord.applies_to!==category)return fail(422,"PRODUCT_CATEGORY_SCOPE_MISMATCH","The selected category does not match this product type.");
   if(subcategoryId){const subcategory=await env.DB.prepare("SELECT id FROM product_subcategories WHERE id=? AND category_id=? AND is_active=1").bind(subcategoryId,categoryId).first<any>();if(!subcategory)return fail(422,"INVALID_PRODUCT_SUBCATEGORY","Choose a subcategory that belongs to the selected category.");}
   if(fitmentType==="vehicle_specific"){
    if(!generationId)return fail(422,"VEHICLE_FITMENT_REQUIRED","Choose the compatible vehicle generation.");
    const generation=await env.DB.prepare("SELECT id FROM catalog_generations WHERE id=? AND is_active=1").bind(generationId).first<any>();
    if(!generation)return fail(422,"INVALID_VEHICLE_FITMENT","Choose an active vehicle generation from the catalogue.");
    if(engineVariantId){
     const engine=await env.DB.prepare("SELECT id FROM catalog_engine_variants WHERE id=? AND generation_id=? AND is_active=1").bind(engineVariantId,generationId).first<any>();
     if(!engine)return fail(422,"INVALID_ENGINE_FITMENT","Choose an engine variant that belongs to the selected generation.");
    }
   }else if(generationId||engineVariantId)return fail(422,"UNEXPECTED_VEHICLE_FITMENT","Universal or non-vehicle-specific products cannot include a vehicle selection.");
   const id=crypto.randomUUID(),sku="PH-"+randomToken(6).toUpperCase();
   const statements=[env.DB.prepare("INSERT INTO products(id,merchant_id,name,category,category_id,subcategory_id,fitment,sku,description,price_piasters,stock_quantity,status,oem_part_number,weight_grams,length_mm,width_mm,height_mm,fitment_type) VALUES(?,?,?,?,?,?,?,?,?,?,?,'draft',?,?,?,?,?,?)").bind(id,merchant.id,name,category,categoryId,subcategoryId||null,fitment,sku,description,price,stock,oemPartNumber,weight,length,width,height,fitmentType)];
   if(fitmentType==="vehicle_specific")statements.push(env.DB.prepare("INSERT INTO product_vehicle_fitments(id,product_id,generation_id,engine_variant_id,verification_status) VALUES(?,?,?,?,'unverified')").bind(crypto.randomUUID(),id,generationId,engineVariantId||null));
   try{await env.DB.batch(statements);}catch{return fail(409,"PRODUCT_CREATE_FAILED","The draft could not be saved. Refresh and try again.");}
   return json({data:{id,status:"draft"}},201);
  }
  const segments=url.pathname.split("/").filter(Boolean);
  if(segments.length===4&&segments[0]==="api"&&segments[1]==="merchant"&&segments[2]==="products"){
   const id=segments[3],item=await env.DB.prepare("SELECT * FROM products WHERE id=? AND merchant_id=?").bind(id,merchant.id).first<any>();
   if(!item)return fail(404,"PRODUCT_NOT_FOUND","Product listing was not found.");
   if(request.method==="DELETE"){await env.DB.prepare("UPDATE products SET status='archived',updated_at=? WHERE id=?").bind(new Date().toISOString(),id).run();return json({data:{success:true}});}
   if(request.method==="PATCH"){
    let body:any;try{body=await request.json()}catch{return fail(400,"INVALID_JSON","Request body must be valid JSON.");}
    const name=String(body.name??item.name).trim(),category=String(body.category??item.category),categoryId=String(body.categoryId??item.category_id??"").trim(),subcategoryId=String(body.subcategoryId??item.subcategory_id??"").trim(),fitment=String(body.fitment??item.fitment).trim(),description=String(body.description??item.description).trim(),oemPartNumber=String(body.oemPartNumber??item.oem_part_number??"").trim(),price=Number(body.pricePiasters??item.price_piasters),stock=Number(body.stockQuantity??item.stock_quantity),weight=Number(body.weightGrams??item.weight_grams),length=Number(body.lengthMm??item.length_mm),width=Number(body.widthMm??item.width_mm),height=Number(body.heightMm??item.height_mm),fitmentType=String(body.fitmentType??item.fitment_type??"vehicle_specific");
    if(price>2000000)return fail(422,"PRICE_LIMIT_EXCEEDED","The maximum allowed listing price is EGP 20,000 because of the current shipping service limits.");
    if(isRestrictedAssembly(name,description))return fail(422,"RESTRICTED_PRODUCT_TYPE","Complete engines, complete gearboxes, and workshop-level assemblies cannot be listed on the current shipping service.");
    if(name.length<3||name.length>140||!["car_parts","motorcycle_parts","workshop"].includes(category)||fitment.length>160||description.length>3000||oemPartNumber.length<2||oemPartNumber.length>100||!Number.isSafeInteger(price)||price<1||!Number.isSafeInteger(stock)||stock<0||stock>1000000||![weight,length,width,height].every(v=>Number.isSafeInteger(v)&&v>0&&v<=1000000)||!["vehicle_specific","universal","not_applicable"].includes(fitmentType)||(category==="workshop"&&fitmentType==="vehicle_specific"))return fail(422,"INVALID_PRODUCT","Enter a valid product name, OEM number, compatibility type, stock, weight, and dimensions.");
    const categoryRecord=categoryId?await env.DB.prepare("SELECT id,applies_to FROM product_categories WHERE id=? AND is_active=1").bind(categoryId).first<any>():null;
    if(!categoryRecord)return fail(422,"PRODUCT_CATEGORY_REQUIRED","Choose an active product category.");
    if(categoryRecord.applies_to!=="all"&&categoryRecord.applies_to!==category)return fail(422,"PRODUCT_CATEGORY_SCOPE_MISMATCH","The selected category does not match this product type.");
    if(subcategoryId){const subcategory=await env.DB.prepare("SELECT id FROM product_subcategories WHERE id=? AND category_id=? AND is_active=1").bind(subcategoryId,categoryId).first<any>();if(!subcategory)return fail(422,"INVALID_PRODUCT_SUBCATEGORY","Choose a subcategory that belongs to the selected category.");}
    let generationId=String(body.generationId??"").trim(),engineVariantId=String(body.engineVariantId??"").trim();
    if(fitmentType==="vehicle_specific"){
     if(!generationId){const existingFitment=await env.DB.prepare("SELECT generation_id,engine_variant_id FROM product_vehicle_fitments WHERE product_id=? ORDER BY created_at LIMIT 1").bind(id).first<any>();generationId=String(existingFitment?.generation_id||"");engineVariantId=String(existingFitment?.engine_variant_id||"");}
     if(!generationId)return fail(422,"VEHICLE_FITMENT_REQUIRED","Choose the compatible vehicle generation.");
     const generation=await env.DB.prepare("SELECT id FROM catalog_generations WHERE id=? AND is_active=1").bind(generationId).first<any>();
     if(!generation)return fail(422,"INVALID_VEHICLE_FITMENT","Choose an active vehicle generation from the catalogue.");
     if(engineVariantId){const engine=await env.DB.prepare("SELECT id FROM catalog_engine_variants WHERE id=? AND generation_id=? AND is_active=1").bind(engineVariantId,generationId).first<any>();if(!engine)return fail(422,"INVALID_ENGINE_FITMENT","Choose an engine variant that belongs to the selected generation.");}
    }else{generationId="";engineVariantId="";}
    const statements=[env.DB.prepare("UPDATE products SET name=?,category=?,category_id=?,subcategory_id=?,fitment=?,description=?,price_piasters=?,stock_quantity=?,oem_part_number=?,weight_grams=?,length_mm=?,width_mm=?,height_mm=?,fitment_type=?,updated_at=? WHERE id=?").bind(name,category,categoryId,subcategoryId||null,fitment,description,price,stock,oemPartNumber,weight,length,width,height,fitmentType,new Date().toISOString(),id),env.DB.prepare("DELETE FROM product_vehicle_fitments WHERE product_id=?").bind(id)];
    if(fitmentType==="vehicle_specific")statements.push(env.DB.prepare("INSERT INTO product_vehicle_fitments(id,product_id,generation_id,engine_variant_id,verification_status) VALUES(?,?,?,?,'unverified')").bind(crypto.randomUUID(),id,generationId,engineVariantId||null));
    await env.DB.batch(statements);return json({data:{success:true}});
   }
  }
  return fail(404,"NOT_FOUND","Merchant endpoint not found.");
 }
 
return null;}
