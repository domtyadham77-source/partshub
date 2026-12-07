import { fireEvent,render,screen } from "@testing-library/react";
import { describe,expect,it,vi } from "vitest";
import { LanguageProvider } from "../../contexts/LanguageContext";
import ProductFilters from "./ProductFilters";

describe("ProductFilters",()=>{
 it("forwards search and managed category changes",()=>{
  const query=vi.fn(),category=vi.fn(),subcategory=vi.fn();
  const categories=[{id:"motorcycle-category",nameAr:"قطع الدراجات",nameEn:"Motorcycle parts",slug:"motorcycle-parts",descriptionAr:"",descriptionEn:"",appliesTo:"motorcycle"}];
  render(<LanguageProvider><ProductFilters query="" onQueryChange={query} categoryId="All" onCategoryChange={category} subcategoryId="" onSubcategoryChange={subcategory} categories={categories}/></LanguageProvider>);
  fireEvent.change(screen.getByLabelText("Search products"),{target:{value:"Toyota"}});
  expect(query).toHaveBeenCalledWith("Toyota");
  fireEvent.click(screen.getByRole("button",{name:"Motorcycle parts"}));
  expect(category).toHaveBeenCalledWith("motorcycle-category");
 });
});
