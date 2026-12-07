import {useEffect,useState} from "react";
import {useSearchParams} from "react-router-dom";
import MainLayout from "../components/layout/MainLayout";
import Badge from "../components/ui/Badge";
import ProductGrid from "../components/products/ProductGrid";
import type {Product} from "../types/product";
import {productsService} from "../services/products";
import {vehicleCatalogService,type CatalogMake,type CatalogModel,type CatalogGeneration,type CatalogEngine} from "../services/vehicleCatalog";
import {useLanguage} from "../contexts/LanguageContext";
import "../styles/catalog.css";

export default function CarsPage(){
 const {t,language}=useLanguage();const [params,setParams]=useSearchParams();
 const [makes,setMakes]=useState<CatalogMake[]>([]);const [models,setModels]=useState<CatalogModel[]>([]);const [generations,setGenerations]=useState<CatalogGeneration[]>([]);const [engines,setEngines]=useState<CatalogEngine[]>([]);
 const [makeId,setMakeId]=useState("");const [modelId,setModelId]=useState("");const [generationId,setGenerationId]=useState("");const [engineId,setEngineId]=useState("");
 const [query,setQuery]=useState("");const [items,setItems]=useState<Product[]>([]);const [loading,setLoading]=useState(false);const [error,setError]=useState("");const [catalogError,setCatalogError]=useState("");
 useEffect(()=>{vehicleCatalogService.makes().then(setMakes).catch(e=>setCatalogError(e instanceof Error?e.message:"Unable to load vehicle manufacturers."));},[]);
 useEffect(()=>{const slug=params.get("make");if(slug&&makes.length&&!makeId){const match=makes.find(x=>x.slug===slug||x.id===slug);if(match)setMakeId(match.id);}},[params,makes,makeId]);
 useEffect(()=>{setModelId("");setGenerationId("");setEngineId("");setModels([]);setGenerations([]);setEngines([]);if(makeId)vehicleCatalogService.models(makeId).then(setModels).catch(()=>setModels([]));},[makeId]);
 useEffect(()=>{setGenerationId("");setEngineId("");setGenerations([]);setEngines([]);if(modelId)vehicleCatalogService.generations(modelId).then(setGenerations).catch(()=>setGenerations([]));},[modelId]);
 useEffect(()=>{setEngineId("");setEngines([]);if(generationId)vehicleCatalogService.engines(generationId).then(setEngines).catch(()=>setEngines([]));},[generationId]);
 useEffect(()=>{if(generationId){const make=makes.find(x=>x.id===makeId);setParams(make?{make:make.slug}:{},{replace:true});}else if(!makeId)setParams({},{replace:true});},[generationId,makeId,makes,setParams]);
 const selectionReady=!!generationId&&(engines.length<=1||!!engineId);
 useEffect(()=>{let active=true;if(!selectionReady){setItems([]);setLoading(false);setError("");return;}setLoading(true);setError("");productsService.list({generationId,engineVariantId:engineId||undefined}).then(x=>{if(active)setItems(x)}).catch(e=>{if(active)setError(e instanceof Error?e.message:"Unable to load compatible listings.")}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[generationId,engineId,selectionReady]);
 const make=makes.find(x=>x.id===makeId),model=models.find(x=>x.id===modelId),generation=generations.find(x=>x.id===generationId),engine=engines.find(x=>x.id===engineId);
 function reset(){setMakeId("");setModelId("");setGenerationId("");setEngineId("");setQuery("");setParams({});}
 const visible=items.filter(p=>!query.trim()||[p.name,p.oemPartNumber||"",p.description].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
 return <MainLayout><section className="catalog-route vehicle-catalog">
  <Badge>{t("PARTS HUB VEHICLE FINDER")}</Badge><h1>{t("Find parts for your exact vehicle.")}</h1><p>{t("Choose your manufacturer, model and generation. Engine details appear only when needed.")}</p>
  {catalogError&&<div className="catalog-state catalog-error" role="alert">{catalogError}</div>}
  <div className="vehicle-step" id="vehicle-make-step"><div className="vehicle-step-heading"><div><span className="vehicle-step-kicker">{t("STEP 1")}</span><h2>{t("Choose manufacturer")}</h2></div>{makeId&&<button className="vehicle-back-button" onClick={reset}>{t("Start over")}</button>}</div>
   <select className="ph-input" value={makeId} onChange={e=>setMakeId(e.target.value)}><option value="">{t("Choose manufacturer")}</option>{makes.map(x=><option key={x.id} value={x.id}>{language==="ar"?x.name_ar:x.name_en}</option>)}</select>
  </div>
  {make&&<div className="vehicle-step" id="vehicle-model-step"><div className="vehicle-step-heading"><div><span className="vehicle-step-kicker">{t("STEP 2")}</span><h2>{t("Choose model")}</h2></div></div><select className="ph-input" value={modelId} onChange={e=>setModelId(e.target.value)}><option value="">{t("Choose model")}</option>{models.map(x=><option key={x.id} value={x.id}>{language==="ar"?x.name_ar:x.name_en}</option>)}</select></div>}
  {model&&<div className="vehicle-step" id="vehicle-generation-step"><div className="vehicle-step-heading"><div><span className="vehicle-step-kicker">{t("STEP 3")}</span><h2>{t("Choose year / generation")}</h2></div></div><select className="ph-input" value={generationId} onChange={e=>setGenerationId(e.target.value)}><option value="">{t("Choose generation")}</option>{generations.map(x=><option key={x.id} value={x.id}>{(language==="ar"?x.name_ar:x.name_en)+" · "+x.year_from+"–"+x.year_to}</option>)}</select></div>}
  {generation&&engines.length>1&&<div className="vehicle-step" id="vehicle-engine-step"><div className="vehicle-step-heading"><div><span className="vehicle-step-kicker">{t("REQUIRED DETAIL")}</span><h2>{t("Choose engine")}</h2></div></div><select className="ph-input" required value={engineId} onChange={e=>setEngineId(e.target.value)}><option value="">{t("Choose engine")}</option>{engines.map(x=><option key={x.id} value={x.id}>{(language==="ar"?x.name_ar:x.name_en)+(x.engine_cc?" · "+x.engine_cc+" cc":"")+(x.engine_code?" · "+x.engine_code:"")}</option>)}</select></div>}
  {generation&&selectionReady&&<div className="vehicle-choice-summary"><strong>{t("Selected vehicle")}: {make?(language==="ar"?make.name_ar:make.name_en):""} · {model?(language==="ar"?model.name_ar:model.name_en):""} · {language==="ar"?generation.name_ar:generation.name_en}</strong><span>{generation.year_from}–{generation.year_to}{engine?" · "+(language==="ar"?engine.name_ar:engine.name_en):""}</span><small>{t("Only administrator-confirmed compatibility is displayed as a match.")}</small></div>}
  {generation&&selectionReady&&<div className="vehicle-step" id="vehicle-parts-step"><div className="vehicle-step-heading"><div><span className="vehicle-step-kicker">{t("CONFIRMED MATCHES")}</span><h2>{t("Parts for your vehicle")}</h2></div><p>{loading?t("Loading listings…"):\`\${visible.length} \${t("matching listings")}\`}</p></div>
   <div className="catalog-controls"><label className="catalog-search"><input value={query} onChange={e=>setQuery(e.target.value)} placeholder={t("Search parts or OEM number")} aria-label={t("Search parts or OEM number")}/></label></div>
   {loading?<div className="catalog-state">{t("Loading products…")}</div>:error?<div className="catalog-state catalog-error" role="alert">{error}</div>:visible.length?<ProductGrid products={visible}/>:<div className="vehicle-catalog-empty"><strong>{t("No confirmed parts listed for this vehicle yet")}</strong>{t("A listing will appear here after its compatibility is confirmed by the marketplace administrator.")}</div>}
  </div>}
 </section></MainLayout>;
}
