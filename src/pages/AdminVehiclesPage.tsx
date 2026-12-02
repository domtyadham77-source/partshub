import {useEffect,useState} from "react";
import MainLayout from "../components/layout/MainLayout";
import {useLanguage} from "../contexts/LanguageContext";
import {vehiclesService,type VehicleBrand,type VehicleModel,type VehicleVariant} from "../services/vehicles";

export default function AdminVehiclesPage(){
 const {t}=useLanguage();
 const [brands,setBrands]=useState<VehicleBrand[]>([]),[models,setModels]=useState<VehicleModel[]>([]),[variants,setVariants]=useState<VehicleVariant[]>([]);
 const [brandId,setBrandId]=useState(""),[modelId,setModelId]=useState("");
 const [brandAr,setBrandAr]=useState(""),[brandEn,setBrandEn]=useState("");
 const [modelAr,setModelAr]=useState(""),[modelEn,setModelEn]=useState("");
 const [engineCc,setEngineCc]=useState(""),[transmission,setTransmission]=useState("manual"),[fuelType,setFuelType]=useState("petrol");
 const [error,setError]=useState(""),[message,setMessage]=useState(""),[busy,setBusy]=useState(false);
 async function load(){const b=await vehiclesService.brands();setBrands(b.items);if(!brandId&&b.items[0])setBrandId(b.items[0].id);const m=await vehiclesService.models(brandId);setModels(m.items);if(!modelId&&m.items[0])setModelId(m.items[0].id);const v=await vehiclesService.variants(modelId);setVariants(v.items);}
 useEffect(()=>{load().catch(e=>setError(e instanceof Error?e.message:"Unable to load vehicle data."));},[]);
 useEffect(()=>{vehiclesService.models(brandId).then(r=>{setModels(r.items);setModelId(r.items[0]?.id||"");}).catch(e=>setError(e instanceof Error?e.message:"Unable to load models."));},[brandId]);
 useEffect(()=>{if(modelId)vehiclesService.variants(modelId).then(r=>setVariants(r.items)).catch(e=>setError(e instanceof Error?e.message:"Unable to load engine variants."));else setVariants([]);},[modelId]);
 async function run(action:()=>Promise<unknown>){setBusy(true);setError("");setMessage("");try{await action();setMessage(t("Saved successfully."));await load();}catch(e){setError(e instanceof Error?e.message:"The operation failed.");}finally{setBusy(false);}}
 return <MainLayout><section className="admin-dashboard"><span className="eyebrow">{t("VEHICLE DATABASE")}</span><h1>{t("Manage vehicle brands and models.")}</h1><p>{t("Add and maintain the vehicle data used by the marketplace vehicle selector.")}</p>
 {error&&<div className="auth-error" role="alert">{error}</div>}{message&&<div className="auth-success" role="status">{message}</div>}
 <div className="admin-category-grid">
 <article><h2>{t("Add a brand")}</h2><label>{t("Arabic name")}<input value={brandAr} onChange={e=>setBrandAr(e.target.value)} /></label><label>{t("English name")}<input value={brandEn} onChange={e=>setBrandEn(e.target.value)} /></label><button disabled={busy||!brandAr.trim()||!brandEn.trim()} onClick={()=>run(async()=>{await vehiclesService.createBrand({nameAr:brandAr,nameEn:brandEn});setBrandAr("");setBrandEn("");})}>{t("Add brand")}</button></article>
 <article><h2>{t("Add a model")}</h2><label>{t("Brand")}<select value={brandId} onChange={e=>setBrandId(e.target.value)}>{brands.map(b=><option key={b.id} value={b.id}>{b.name_ar} / {b.name_en}</option>)}</select></label><label>{t("Arabic model name")}<input value={modelAr} onChange={e=>setModelAr(e.target.value)}/></label><label>{t("English model name")}<input value={modelEn} onChange={e=>setModelEn(e.target.value)}/></label><button disabled={busy||!brandId||!modelAr.trim()||!modelEn.trim()} onClick={()=>run(async()=>{await vehiclesService.createModel({brandId,nameAr:modelAr,nameEn:modelEn});setModelAr("");setModelEn("");})}>{t("Add model")}</button></article>
 <article><h2>{t("Add engine and transmission")}</h2><label>{t("Model")}<select value={modelId} onChange={e=>setModelId(e.target.value)}>{models.map(m=><option key={m.id} value={m.id}>{m.name_ar} / {m.name_en}</option>)}</select></label><label>{t("Engine capacity (cc)")}<input type="number" min="50" max="20000" value={engineCc} onChange={e=>setEngineCc(e.target.value)}/></label><label>{t("Transmission")}<select value={transmission} onChange={e=>setTransmission(e.target.value)}><option value="manual">{t("Manual")}</option><option value="automatic">{t("Automatic")}</option><option value="cvt">CVT</option><option value="dual_clutch">{t("Dual clutch")}</option><option value="other">{t("Other")}</option></select></label><label>{t("Fuel type")}<select value={fuelType} onChange={e=>setFuelType(e.target.value)}><option value="petrol">{t("Petrol")}</option><option value="diesel">{t("Diesel")}</option><option value="hybrid">{t("Hybrid")}</option><option value="electric">{t("Electric")}</option><option value="other">{t("Other")}</option></select></label><button disabled={busy||!modelId||!engineCc} onClick={()=>run(async()=>{await vehiclesService.createVariant({modelId,engineCc:Number(engineCc),transmission,fuelType});setEngineCc("");})}>{t("Add variant")}</button></article>
 </div>
 <div className="admin-action-list"><h2>{t("Saved vehicle data")}</h2><p>{t("Brands")}: {brands.length} · {t("Models")}: {models.length} · {t("Engine options")}: {variants.length}</p>{brands.map(b=><div className="admin-action-link" key={b.id}><span>{b.name_ar} / {b.name_en}</span><button disabled={busy||!b.is_active} onClick={()=>run(()=>vehiclesService.disable("brands",b.id))}>{t("Disable")}</button></div>)}</div>
 </section></MainLayout>;
}
