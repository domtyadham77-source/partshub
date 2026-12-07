import type {ReactNode} from "react";
import {describe,expect,it,vi} from "vitest";
import {render,screen} from "@testing-library/react";
import {BrowserRouter} from "react-router-dom";
import {LanguageProvider} from "../contexts/LanguageContext";
import CarsPage from "./CarsPage";
import VehicleMakeCards from "../components/vehicles/VehicleMakeCards";
const {sampleMakes}=vi.hoisted(()=>({sampleMakes:[
 {id:"make-chevrolet",name_ar:"شيفروليه",name_en:"Chevrolet",slug:"chevrolet",logo_url:"",market_scope:"egypt"},
 {id:"make-opel",name_ar:"أوبل",name_en:"Opel",slug:"opel",logo_url:"",market_scope:"egypt"},
 {id:"make-mercedes",name_ar:"مرسيدس",name_en:"Mercedes-Benz",slug:"mercedes-benz",logo_url:"",market_scope:"egypt"}
]}));
vi.mock("../components/layout/MainLayout",()=>({default:({children}:{children:ReactNode})=><div>{children}</div>}));
vi.mock("../components/products/ProductGrid",()=>({default:({products}:{products:any[]})=><div data-testid="vehicle-products">{products.length}</div>}));
vi.mock("../services/products",()=>({productsService:{list:async()=>[],get:async()=>null}}));
vi.mock("../services/vehicleCatalog",()=>({vehicleCatalogService:{makes:vi.fn().mockResolvedValue(sampleMakes),models:vi.fn().mockResolvedValue([]),generations:vi.fn().mockResolvedValue([]),engines:vi.fn().mockResolvedValue([])}}));
describe("CarsPage",()=>{
 it("starts with manufacturer image cards instead of dropdown fields",async()=>{
  render(<BrowserRouter><LanguageProvider><CarsPage/></LanguageProvider></BrowserRouter>);
  expect(screen.getByRole("heading",{name:"Choose manufacturer"})).toBeInTheDocument();
  expect(await screen.findByRole("link",{name:/Chevrolet/})).toBeInTheDocument();
  expect(screen.getByRole("link",{name:/Opel/})).toBeInTheDocument();
  expect(document.querySelectorAll("select")).toHaveLength(0);
 });
 it("renders the same manufacturer card component for homepage and vehicle page",async()=>{
  render(<BrowserRouter><LanguageProvider><VehicleMakeCards compact/></LanguageProvider></BrowserRouter>);
  expect(await screen.findByRole("link",{name:/Mercedes-Benz/})).toBeInTheDocument();
 });
});
