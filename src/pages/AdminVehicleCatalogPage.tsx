import {useEffect,useState,type FormEvent} from "react";
import {Plus,RefreshCw,Trash2} from "lucide-react";
import MainLayout from "../components/layout/MainLayout";
import Badge from "../components/ui/Badge";
import Input from "../components/ui/Input";
import Button from "../components/ui/Button";
import {vehicleCatalogService,vehicleCatalogAdminService,type CatalogMake,type CatalogModel,type CatalogGeneration,type CatalogEngine} from "../services/vehicleCatalog";
type Level="makes"|"models"|"generations"|"engines";
export default function AdminVehicleCatalogPage(){
 const [makes,setMakes]=useState<CatalogMake[]>([]);const [models,setModels]=useState<CatalogModel[]>([]);const [generations,setGenerations]=useState<CatalogGeneration[]>([]);const [engines,setEngines]=useState<CatalogEngine[]>([]);
 const [makeId,setMakeId]=useState("");const [modelId,setModelId]=useState("");const [generationId,setGenerationId]=useState("");const [level,setLevel]=useState<Level>("makes");
 const [nameAr,setNameAr]=useState("");const [nameEn,setNameEn]=useState("");const [slug,setSlug]=useState("");const [yearFrom,setYearFrom]=useState("");const [yearTo,setYearTo]=useState("");const [engineCc,setEngineCc]=useState("");const [engineCode,setEngineCode]=useState("");
 const [loading,setLoading]=useState(true);const [busy,setBusy]=useState(false);const [error,setError]=useState("");
 async function loadMakes(){setLoading(true);try{const rows=await vehicleCatalogService.makes();setMakes(rows);if(!makeId&&rows[0])setMakeId(rows[0].id);}catch(e){setError(e instanceof Error?e.message:"Unable to load vehicle catalogue.")}finally{setLoading(false)}}
 useEffect(()=>{void loadMakes()},[]);
 useEffect(()=>{setModels([]);setModelId("");setGenerations([]);setGenerationId("");setEngines([]);if(makeId)vehicleCatalogService.models(makeId).then(rows=>{setModels(rows);if(rows[0])setModelId(rows[0].id)}).catch(()=>setModels([]));},[makeId]);
 useEffect(()=>{setGenerations([]);setGenerationId("");setEngines([]);if(modelId)vehicleCatalogService.generations(modelId).then(rows=>{setGenerations(rows);if(rows[0])setGenerationId(rows[0].id)}).catch(()=>setGenerations([]));},[modelId]);
 useEffect(()=>{setEngines([]);if(generationId)vehicleCatalogService.engines(generationId).then(setEngines).catch(()=>setEngines([]));},[generationId]);
 function resetForm(){setNameAr("");setNameEn("");setSlug("");setYearFrom("");setYearTo("");setEngineCc("");setEngineCode("");}
 async function create(e:FormEvent){e.preventDefault();setBusy(true);setError("");try{
  if(level==="makes")await vehicleCatalogAdminService.create("makes",{name_ar:nameAr,name_en:nameEn,slug});
  if(level==="models"){if(!makeId)throw new Error("Choose a manufacturer first.");await vehicleCatalogAdminService.create("models",{make_id:makeId,name_ar:nameAr,name_en:nameEn,slug});}
  if(level==="generations"){if(!modelId)throw new Error("Choose a model first.");await vehicleCatalogAdminService.create("generations",{model_id:modelId,name_ar:nameAr,name_en:nameEn,slug,year_from:Number(yearFrom),year_to:Number(yearTo)});}
  if(level==="engines"){if(!generationId)throw new Error("Choose a generation first.");await vehicleCatalogAdminService.create("engines",{generation_id:generationId,name_ar:nameAr,name_en:nameEn,engine_cc:engineCc?Number(engineCc):null,engine_code:engineCode,fuel_type:"petrol",transmission:"other"});}
  resetForm();await loadMakes();
  if(makeId){const rows=await vehicleCatalogService.models(makeId);setModels(rows);}
  if(modelId){const rows=await vehicleCatalogService.generations(modelId);setGenerations(rows);}
  if(generationId)setEngines(await vehicleCatalogService.engines(generationId));
 }catch(e){setError(e instanceof Error?e.message:"Unable to save catalogue entry.")}finally{setBusy(false)}}
 async function disable(kind:Level,id:string){if(!window.confirm("Hide this catalogue entry? It will no longer be offered in vehicle selection."))return;setBusy(true);try{await vehicleCatalogAdminService.disable(kind,id);await loadMakes();if(makeId)setModels(await vehicleCatalogService.models(makeId));if(modelId)setGenerations(await vehicleCatalogService.generations(modelId));if(generationId)setEngines(await vehicleCatalogService.engines(generationId));}catch(e){setError(e instanceof Error?e.message:"Unable to hide catalogue entry.")}finally{setBusy(false)}}
 return <MainLayout><section className="admin-dashboard"><span className="eyebrow">VEHICLE DATA MANAGEMENT</span><h1>Vehicle catalogue.</h1><p>Manage makes, models, generations and engine variants. Add entries only after checking Egyptian-market sources.</p>{error&&<div className="auth-error" role="alert">{error}</div>}
 <div className="vehicle-step"><div className="vehicle-step-heading"><h2>Browse existing catalogue</h2><button onClick={()=>void loadMakes()} aria-label="Refresh"><RefreshCw size={15}/></button></div><select className="ph-input" value={makeId} onChange={e=>setMakeId(e.target.value)}><option value="">Choose make</option>{makes.map(x=><option key={x.id} value={x.id}>{x.name_en} · {x.name_ar}</option>)}</select><select className="ph-input" value={modelId} onChange={e=>setModelId(e.target.value)} disabled={!makeId}><option value="">Choose model</option>{models.map(x=><option key={x.id} value={x.id}>{x.name_en}</option>)}</select><select className="ph-input" value={generationId} onChange={e=>setGenerationId(e.target.value)} disabled={!modelId}><option value="">Choose generation</option>{generations.map(x=><option key={x.id} value={x.id}>{x.name_en} · {x.year_from}–{x.year_to}</option>)}</select></div>
 <form className="merchant-product-form" onSubmit={create}><h2>Add catalogue entry</h2><div className="ph-field"><label>Entry type</label><select className="ph-input" value={level} onChange={e=>{setLevel(e.target.value as Level);resetForm()}}><option value="makes">Manufacturer</option><option value="models">Model</option><option value="generations">Generation / year range</option><option value="engines">Engine variant</option></select></div>
 {level!=="makes"&&<p className="form-hint">Parent selection: {level==="models"?(makes.find(x=>x.id===makeId)?.name_en||"Choose a manufacturer"):level==="generations"?(models.find(x=>x.id===modelId)?.name_en||"Choose a model"):(generations.find(x=>x.id===generationId)?.name_en||"Choose a generation")}</p>}
 {level!=="engines"&&<><Input label="Arabic name" required value={nameAr} onChange={e=>setNameAr(e.target.value)}/><Input label="English name" required value={nameEn} onChange={e=>setNameEn(e.target.value)}/><Input label="Slug" required value={slug} onChange={e=>setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g,"-"))}/></>}
 {level==="engines"&&<><Input label="Arabic engine name (optional)" value={nameAr} onChange={e=>setNameAr(e.target.value)}/><Input label="English engine name" required value={nameEn} onChange={e=>setNameEn(e.target.value)}/><Input label="Engine capacity (cc)" type="number" min="50" max="20000" value={engineCc} onChange={e=>setEngineCc(e.target.value)}/><Input label="Engine code (optional)" value={engineCode} onChange={e=>setEngineCode(e.target.value)}/></>}
 {level==="generations"&&<><Input label="Year from" type="number" min="1900" max="2100" required value={yearFrom} onChange={e=>setYearFrom(e.target.value)}/><Input label="Year to" type="number" min="1900" max="2100" required value={yearTo} onChange={e=>setYearTo(e.target.value)}/></>}
 <Button type="submit" disabled={busy||loading||(level==="models"&&!makeId)||(level==="generations"&&!modelId)||(level==="engines"&&!generationId)}><Plus size={15}/> Save entry</Button></form>
 <div className="merchant-list-heading"><h2>Current entries</h2><Badge>{makes.length} makes</Badge></div>{loading?<div className="catalog-state">Loading catalogue…</div>:<div className="admin-merchant-list">
 {makes.map(x=><article key={x.id}><div><b>{x.name_en} · {x.name_ar}</b><small>{x.slug}</small></div><button disabled={busy} onClick={()=>void disable("makes",x.id)}><Trash2 size={14}/> Hide</button></article>)}
 {models.map(x=><article key={x.id}><div><b>{x.name_en}</b><small>Model · {x.slug}</small></div><button disabled={busy} onClick={()=>void disable("models",x.id)}><Trash2 size={14}/> Hide</button></article>)}
 {generations.map(x=><article key={x.id}><div><b>{x.name_en}</b><small>{x.year_from}–{x.year_to}</small></div><button disabled={busy} onClick={()=>void disable("generations",x.id)}><Trash2 size={14}/> Hide</button></article>)}
 {engines.map(x=><article key={x.id}><div><b>{x.name_en}</b><small>{x.engine_cc||"CC unspecified"} {x.engine_code}</small></div><button disabled={busy} onClick={()=>void disable("engines",x.id)}><Trash2 size={14}/> Hide</button></article>)}
 </div>}
 </section></MainLayout>;
}
