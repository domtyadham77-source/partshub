import {beforeEach,describe,expect,it,vi} from "vitest";
vi.mock("./api",()=>({apiRequest:vi.fn()}));
import {apiRequest} from "./api";
import {categoriesService} from "./categories";

describe("categoriesService",()=>{
 beforeEach(()=>vi.clearAllMocks());
 it("loads managed categories from the public API",async()=>{
  const items=[{id:"car-parts",nameAr:"قطع غيار السيارات",nameEn:"Car parts",slug:"car-parts",descriptionAr:"",descriptionEn:"",appliesTo:"car"}];
  vi.mocked(apiRequest).mockResolvedValue({items});
  await expect(categoriesService.list()).resolves.toEqual(items);
  expect(apiRequest).toHaveBeenCalledWith("/categories");
 });
 it("loads subcategories for a selected category",async()=>{
  const items=[{id:"brakes",categoryId:"car-parts",nameAr:"فرامل",nameEn:"Brakes",slug:"brakes",descriptionAr:"",descriptionEn:""}];
  vi.mocked(apiRequest).mockResolvedValue({items});
  await expect(categoriesService.subcategories("car-parts")).resolves.toEqual(items);
  expect(apiRequest).toHaveBeenCalledWith("/categories/car-parts");
 });
});
