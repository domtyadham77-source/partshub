import {useEffect,useMemo,useState,type ChangeEvent} from "react";
import {Plus,Save,Trash2,ImagePlus,ChevronRight,RefreshCw,Edit3,FileArchive} from "lucide-react";
import MainLayout from "../components/layout/MainLayout";
import Badge from "../components/ui/Badge";
import {adminService} from "../services/admin";
import type {VehicleBrand,VehicleCatalog,VehicleModel} from "../services/vehicleCatalog";
import {useLanguage} from "../contexts/LanguageContext";

const id=()=>crypto.randomUUID();
async function compressLogo(blob:Blob):Promise<string>{
 const objectUrl=URL.createObjectURL(blob);
 try{return await new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>{const scale=Math.min(1,480/image.width,320/image.height);const canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));const context=canvas.getContext("2d");if(!context){reject(new Error("Could not process image."));return;}context.fillStyle="#ffffff";context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(image,0,0,canvas.width,canvas.height);resolve(canvas.toDataURL("image/webp",0.76));};image.onerror=()=>reject(new Error("Invalid image in ZIP."));image.src=objectUrl;});}finally{URL.revokeObjectURL(objectUrl);}
}
async function readBrandZip(file:File):Promise<Array<{name:string;imageUrl:string}>>{
 const buffer=await file.arrayBuffer();const view=new DataView(buffer);let end=-1;
 for(let i=view.byteLength-22;i>=Math.max(0,view.byteLength-65558);i--){if(view.getUint32(i,true)===0x06054b50){end=i;break;}}
 if(end<0)throw new Error("ZIP archive directory was not found.");
 const count=view.getUint16(end+10,true);if(count>100)throw new Error("The ZIP contains too many files.");
 let offset=view.getUint32(end+16,true);const files:Array<{name:string;blob:Blob}>=[];
 for(let i=0;i<count;i++){
  if(view.getUint32(offset,true)!==0x02014b50)break;
  const method=view.getUint16(offset+10,true),compressedSize=view.getUint32(offset+20,true),uncompressedSize=view.getUint32(offset+24,true);
  const nameLength=view.getUint16(offset+28,true),extraLength=view.getUint16(offset+30,true),commentLength=view.getUint16(offset+32,true),localOffset=view.getUint32(offset+42,true);
  const name=new TextDecoder().decode(new Uint8Array(buffer,offset+46,nameLength));offset+=46+nameLength+extraLength+commentLength;
  if(!/\.png$/i.test(name)||name.endsWith("/"))continue;
  if(uncompressedSize>1024*1024)continue;
  const localNameLength=view.getUint16(localOffset+26,true),localExtraLength=view.getUint16(localOffset+28,true),dataOffset=localOffset+30+localNameLength+localExtraLength;
  const compressed=new Uint8Array(buffer,dataOffset,compressedSize);let bytes:Uint8Array;
  if(method===0)bytes=compressed;
  else if(method===8){const stream=new Blob([compressed]).stream().pipeThrough(new DecompressionStream("deflate-raw"));bytes=new Uint8Array(await new Response(stream).arrayBuffer());}
  else continue;
  files.push({name,blob:new Blob([bytes],{type:"image/png"})});
 }
 const hasPeugeotOne=files.some(f=>f.name.split("/").pop()?.toLowerCase()==="1peugeot.png");
 const normalized=(value:string)=>value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"").replace(/^1/,"");
 const aliases:Record<string,string>={alfaromeo:"alfa-romeo",dsautomobiles:"ds-automobiles",mercedesbenz:"mercedes-benz",ssangyong:"kgm"};
 const images:Array<{name:string;imageUrl:string}>=[];
 for(const item of files){
  const basename=item.name.split("/").pop()||item.name;
  if(hasPeugeotOne&&basename.toLowerCase()==="peugeot.png")continue;
  const key=normalized(basename.replace(/\.png$/i,""));const brandKey=aliases[key]||key;
  const data=await compressLogo(item.blob);images.push({name:brandKey,imageUrl:data});
 }
 return images;
}

export default function AdminCategoriesPage(){
 const {language}=useLanguage();const ar=language==="ar";
 const [catalog,setCatalog]=useState<VehicleCatalog>({brands:[]});const [loading,setLoading]=useState(true);const [saving,setSaving]=useState(false);const [importingLogos,setImportingLogos]=useState(false);const [error,setError]=useState("");const [notice,setNotice]=useState("");
 const [selectedBrandId,setSelectedBrandId]=useState("");const [selectedModelId,setSelectedModelId]=useState("");
 const [brandName,setBrandName]=useState("");const [brandNameAr,setBrandNameAr]=useState("");const [brandImage,setBrandImage]=useState("");
 const [modelName,setModelName]=useState("");const [modelNameAr,setModelNameAr]=useState("");
 const [cc,setCc]=useState("1600");const [auto,setAuto]=useState(true);const [manual,setManual]=useState(true);
 const [editingBrand,setEditingBrand]=useState(false);const [editingModel,setEditingModel]=useState(false);
 const selectedBrand=useMemo(()=>catalog.brands.find(b=>b.id===selectedBrandId)||null,[catalog.brands,selectedBrandId]);
 const selectedModel=useMemo(()=>selectedBrand?.models.find(m=>m.id===selectedModelId)||null,[selectedBrand,selectedModelId]);
 async function load(){setLoading(true);setError("");try{const value=await adminService.vehicleCatalog();setCatalog(value);if(value.brands.length)setSelectedBrandId(value.brands[0].id)}catch(e){setError(e instanceof Error?e.message:"Unable to load vehicle brands.")}finally{setLoading(false)}}
 useEffect(()=>{void load()},[]);
 async function persist(next:VehicleCatalog){setSaving(true);setError("");setNotice("");try{await adminService.saveVehicleCatalog(next);setCatalog(next);setNotice(ar?"تم حفظ بيانات الماركات والموديلات بنجاح.":"Vehicle brands and models saved successfully.")}catch(e){setError(e instanceof Error?e.message:"Unable to save the vehicle catalog.")}finally{setSaving(false)}}
 function addBrand(){if(!brandName.trim()||!brandNameAr.trim())return;const item:VehicleBrand={id:id(),name:brandName.trim(),nameAr:brandNameAr.trim(),imageUrl:brandImage,models:[]};const next={brands:[...catalog.brands,item]};setSelectedBrandId(item.id);setSelectedModelId("");setBrandName("");setBrandNameAr("");setBrandImage("");setEditingBrand(false);void persist(next)}
 function updateBrand(){if(!selectedBrand||!brandName.trim()||!brandNameAr.trim())return;const next={brands:catalog.brands.map(b=>b.id===selectedBrand.id?{...b,name:brandName.trim(),nameAr:brandNameAr.trim(),imageUrl:brandImage||b.imageUrl}:b)};setEditingBrand(false);void persist(next)}
 function editBrand(){if(!selectedBrand)return;setBrandName(selectedBrand.name);setBrandNameAr(selectedBrand.nameAr);setBrandImage(selectedBrand.imageUrl);setEditingBrand(true)}
 function deleteBrand(){if(!selectedBrand||!window.confirm(ar?"هل تريد حذف الماركة وكل موديلاتها؟":"Delete this brand and all its models?"))return;const next={brands:catalog.brands.filter(b=>b.id!==selectedBrand.id)};setSelectedBrandId(next.brands[0]?.id||"");setSelectedModelId("");void persist(next)}
 function addModel(){if(!selectedBrand||!modelName.trim()||!modelNameAr.trim())return;const item:VehicleModel={id:id(),name:modelName.trim(),nameAr:modelNameAr.trim(),engineOptions:[]};const next={brands:catalog.brands.map(b=>b.id===selectedBrand.id?{...b,models:[...b.models,item]}:b)};setSelectedModelId(item.id);setModelName("");setModelNameAr("");void persist(next)}
 function editModel(){if(!selectedModel||!modelName.trim()||!modelNameAr.trim())return;const next={brands:catalog.brands.map(b=>b.id===selectedBrandId?{...b,models:b.models.map(m=>m.id===selectedModel.id?{...m,name:modelName.trim(),nameAr:modelNameAr.trim()}:m)}:b)};setEditingModel(false);void persist(next)}
 function beginEditModel(){if(!selectedModel)return;setModelName(selectedModel.name);setModelNameAr(selectedModel.nameAr);setEditingModel(true)}
 function deleteModel(){if(!selectedBrand||!selectedModel||!window.confirm(ar?"حذف الموديل؟":"Delete this model?"))return;const next={brands:catalog.brands.map(b=>b.id===selectedBrand.id?{...b,models:b.models.filter(m=>m.id!==selectedModel.id)}:b)};setSelectedModelId("");void persist(next)}
 function addEngine(){if(!selectedBrand||!selectedModel)return;const capacity=Number(cc);const transmissions:( "automatic"|"manual")[]=[];if(auto)transmissions.push("automatic");if(manual)transmissions.push("manual");if(!Number.isInteger(capacity)||capacity<400||capacity>10000||!transmissions.length){setError(ar?"راجع سعة المحرك واختار نوع فتيس واحد على الأقل.":"Enter a valid engine capacity and choose at least one transmission.");return;}const next={brands:catalog.brands.map(b=>b.id===selectedBrand.id?{...b,models:b.models.map(m=>m.id===selectedModel.id?{...m,engineOptions:[...m.engineOptions,{id:id(),cc:capacity,transmissions}]}:m)}:b)};void persist(next)}
 function removeEngine(engineId:string){if(!selectedBrand||!selectedModel)return;const next={brands:catalog.brands.map(b=>b.id===selectedBrand.id?{...b,models:b.models.map(m=>m.id===selectedModel.id?{...m,engineOptions:m.engineOptions.filter(e=>e.id!==engineId)}:m)}:b)};void persist(next)}
 async function handleBrandZip(e:ChangeEvent<HTMLInputElement>){
  const file=e.target.files?.[0];if(!file)return;setImportingLogos(true);setError("");setNotice("");
  try{
   if(!file.name.toLowerCase().endsWith(".zip")||file.size>15*1024*1024)throw new Error(ar?"اختار ملف ZIP حجمه أقل من 15 ميجابايت.":"Choose a ZIP file smaller than 15 MB.");
   const imported=await readBrandZip(file);const imageMap=new Map(imported.map(item=>[item.name,item.imageUrl]));
   const next={brands:catalog.brands.map(b=>{const key=b.name.normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");const aliases:Record<string,string>={alfaromeo:"alfa-romeo",dsautomobiles:"ds-automobiles",mercedesbenz:"mercedes-benz",ssangyong:"kgm"};const match=imageMap.get(aliases[key]||key);return match?{...b,imageUrl:match}:b;})};
   const matched=next.brands.filter(b=>b.imageUrl&&imageMap.has((b.name||"").toLowerCase().replace(/[^a-z0-9]/g,""))).length;
   if(!imported.length||!next.brands.some(b=>imageMap.has(b.id)||imageMap.has(b.name.toLowerCase().replace(/[^a-z0-9]/g,""))||b.imageUrl!==catalog.brands.find(old=>old.id===b.id)?.imageUrl))throw new Error(ar?"لم أتعرف على أسماء الماركات داخل الملف.":"No matching brand logo filenames were found in the ZIP.");
   await persist(next);setNotice(ar?"تم استيراد صور الماركات. وتم الاحتفاظ بصورة 1Peugeot.png فقط لبيجو.":"Brand logos imported. 1Peugeot.png was kept as the Peugeot logo."); 
  }catch(err){setError(err instanceof Error?err.message:"Unable to import brand logos.");}
  finally{setImportingLogos(false);e.target.value="";}
 }
 function handleImage(e:ChangeEvent<HTMLInputElement>){const file=e.target.files?.[0];if(!file)return;if(!file.type.startsWith("image/")||file.size>2*1024*1024){setError(ar?"اختار صورة أقل من 2 ميجابايت.":"Choose an image smaller than 2 MB.");e.target.value="";return;}const reader=new FileReader();reader.onload=()=>{const image=new Image();image.onload=()=>{const scale=Math.min(1,480/image.width,320/image.height);const canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));const context=canvas.getContext("2d");if(!context){setError(ar?"تعذر تجهيز الصورة.":"Could not process the image.");return;}context.fillStyle="#ffffff";context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(image,0,0,canvas.width,canvas.height);setBrandImage(canvas.toDataURL("image/webp",0.78));};image.onerror=()=>setError(ar?"ملف الصورة غير صالح.":"The image file is invalid.");image.src=String(reader.result||"")};reader.readAsDataURL(file)}
 return <MainLayout><section className="admin-dashboard admin-vehicle-manager"><div className="admin-vehicle-heading"><div><span className="eyebrow">MARKETPLACE VEHICLES</span><h1>{ar?"إدارة ماركات وموديلات السيارات":"Vehicle brands & models"}</h1><p>{ar?"أضف الماركات والموديلات وسعات المحرك وأنواع الفتيس. التغييرات تظهر في اختيار السيارة بالسوق.":"Manage the brands, models, engine sizes and transmissions shown in the marketplace vehicle selector."}</p></div><Badge tone="orange">{catalog.brands.length} {ar?"ماركة":"brands"}</Badge></div>
 {error&&<div className="auth-error" role="alert">{error}</div>}{notice&&<div className="auth-success" role="status">{notice}</div>}
 {loading?<div className="catalog-state">{ar?"جارٍ تحميل البيانات…":"Loading vehicle catalog…"}</div>:<div className="admin-vehicle-layout">
  <div className="admin-vehicle-panel"><div className="admin-vehicle-panel-title"><h2>{ar?"الماركات":"Brands"}</h2><button type="button" className="admin-refresh" onClick={()=>void load()}><RefreshCw size={14}/></button></div>
   <label className="admin-image-picker admin-zip-picker"><FileArchive size={18}/>{importingLogos?(ar?"جارٍ استيراد الصور…":"Importing logos…"):(ar?"استيراد صور الماركات من ZIP":"Import brand logos from ZIP")}<input type="file" accept=".zip,application/zip" onChange={handleBrandZip} disabled={importingLogos||saving}/></label>
   <div className="admin-brand-list">{catalog.brands.map(b=><button type="button" key={b.id} className={selectedBrandId===b.id?"active":""} onClick={()=>{setSelectedBrandId(b.id);setSelectedModelId("");setEditingBrand(false);setEditingModel(false)}}><span className="admin-brand-avatar">{b.imageUrl?<img src={b.imageUrl} alt=""/>:b.name.slice(0,2).toUpperCase()}</span><span><b>{ar?b.nameAr:b.name}</b><small>{b.models.length} {ar?"موديل":"models"}</small></span><ChevronRight size={15}/></button>)}</div>
   <div className="admin-inline-form"><h3>{editingBrand?(ar?"تعديل الماركة":"Edit brand"):(ar?"إضافة ماركة جديدة":"Add a brand")}</h3><label>{ar?"اسم الماركة بالإنجليزية":"Brand name (English)"}</label><input className="ph-input" value={brandName} onChange={e=>setBrandName(e.target.value)} placeholder="e.g. Toyota"/><label>{ar?"اسم الماركة بالعربية":"Brand name (Arabic)"}</label><input className="ph-input" value={brandNameAr} onChange={e=>setBrandNameAr(e.target.value)} placeholder="مثلاً تويوتا"/><label>{ar?"صورة / لوجو الماركة":"Brand logo"}</label><label className="admin-image-picker"><ImagePlus size={18}/>{ar?"اختار صورة":"Choose image"}<input type="file" accept="image/*" onChange={handleImage}/></label>{brandImage&&<img className="admin-brand-preview" src={brandImage} alt="Brand preview"/>}<button type="button" className="ph-button ph-button-primary" disabled={saving||!brandName.trim()||!brandNameAr.trim()} onClick={editingBrand?updateBrand:addBrand}><Plus size={15}/>{editingBrand?(ar?"حفظ التعديل":"Save brand"):(ar?"إضافة الماركة":"Add brand")}</button>{editingBrand&&<button type="button" className="ph-button ph-button-secondary" onClick={()=>{setEditingBrand(false);setBrandName("");setBrandNameAr("");setBrandImage("")}}>{ar?"إلغاء":"Cancel"}</button>}{selectedBrand&&<div className="admin-danger-actions"><button type="button" onClick={editBrand}><Edit3 size={14}/>{ar?"تعديل المحددة":"Edit selected"}</button><button type="button" onClick={deleteBrand}><Trash2 size={14}/>{ar?"حذف الماركة":"Delete brand"}</button></div>}</div>
  </div>
  <div className="admin-vehicle-panel admin-model-panel"><div className="admin-vehicle-panel-title"><h2>{ar?"الموديلات":"Models"} {selectedBrand&&<span>· {ar?selectedBrand.nameAr:selectedBrand.name}</span>}</h2></div>
   {!selectedBrand?<div className="catalog-state">{ar?"اختار ماركة أولاً.":"Select a brand first."}</div>:<>
    <div className="admin-model-list">{selectedBrand.models.map(m=><button type="button" key={m.id} className={selectedModelId===m.id?"active":""} onClick={()=>{setSelectedModelId(m.id);setEditingModel(false)}}><span><b>{ar?m.nameAr:m.name}</b><small>{m.engineOptions.map(e=>e.cc+" CC").join(" · ")|| (ar?"لا توجد سعات بعد":"No engine sizes yet")}</small></span><ChevronRight size={15}/></button>)}</div>
    <div className="admin-inline-form"><h3>{editingModel?(ar?"تعديل الموديل":"Edit model"):(ar?"إضافة موديل":"Add a model")}</h3><label>{ar?"اسم الموديل بالإنجليزية":"Model name (English)"}</label><input className="ph-input" value={modelName} onChange={e=>setModelName(e.target.value)} placeholder="e.g. Corolla"/><label>{ar?"اسم الموديل بالعربية":"Model name (Arabic)"}</label><input className="ph-input" value={modelNameAr} onChange={e=>setModelNameAr(e.target.value)} placeholder="مثلاً كورولا"/><button type="button" className="ph-button ph-button-primary" disabled={saving||!modelName.trim()||!modelNameAr.trim()} onClick={editingModel?editModel:addModel}><Plus size={15}/>{editingModel?(ar?"حفظ الموديل":"Save model"):(ar?"إضافة الموديل":"Add model")}</button>{editingModel&&<button type="button" className="ph-button ph-button-secondary" onClick={()=>setEditingModel(false)}>{ar?"إلغاء":"Cancel"}</button>}{selectedModel&&<div className="admin-danger-actions"><button type="button" onClick={beginEditModel}><Edit3 size={14}/>{ar?"تعديل الموديل المحدد":"Edit selected model"}</button><button type="button" onClick={deleteModel}><Trash2 size={14}/>{ar?"حذف الموديل":"Delete model"}</button></div>}</div>
    {selectedModel&&<div className="admin-inline-form admin-engine-form"><h3>{ar?"سعات المحرك والفتيس":"Engine sizes & transmissions"}</h3><div className="admin-engine-list">{selectedModel.engineOptions.map(e=><div key={e.id}><b>{e.cc} CC</b><span>{e.transmissions.map(t=>t==="automatic"?(ar?"أوتوماتيك":"Automatic"):(ar?"مانيوال":"Manual")).join(" / ")}</span><button type="button" onClick={()=>removeEngine(e.id)} aria-label="Remove engine option"><Trash2 size={14}/></button></div>)}</div><label>{ar?"سعة المحرك (CC)":"Engine capacity (CC)"}</label><input className="ph-input" type="number" min="400" max="10000" step="50" value={cc} onChange={e=>setCc(e.target.value)}/><div className="admin-transmission-checks"><label><input type="checkbox" checked={auto} onChange={e=>setAuto(e.target.checked)}/>{ar?"أوتوماتيك":"Automatic"}</label><label><input type="checkbox" checked={manual} onChange={e=>setManual(e.target.checked)}/>{ar?"مانيوال":"Manual"}</label></div><button type="button" className="ph-button ph-button-primary" disabled={saving} onClick={addEngine}><Plus size={15}/>{ar?"إضافة السعة والفتيس":"Add engine option"}</button></div>}
   </>}
  </div>
 </div>}
 <div className="admin-vehicle-footer"><span>{ar?"أي ماركة أو موديل جديد تقدر تضيفه من هنا في أي وقت.":"You can add more brands and models here whenever you need."}</span><button type="button" className="ph-button ph-button-primary" disabled={saving} onClick={()=>void persist(catalog)}><Save size={15}/>{saving?(ar?"جارٍ الحفظ…":"Saving…"):(ar?"حفظ كل التغييرات":"Save all changes")}</button></div>
 </section></MainLayout>;
}
