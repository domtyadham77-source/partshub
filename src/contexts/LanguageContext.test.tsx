import {render,screen} from "@testing-library/react";
import {describe,it,expect} from "vitest";
import {LanguageProvider,useLanguage} from "./LanguageContext";

function LanguageProbe(){
 const {language,direction}=useLanguage();
 return <div data-testid="language" data-language={language} data-direction={direction}>{language}</div>;
}

describe("default language",()=>{
 it("starts first-time visitors in Arabic and RTL",()=>{
  localStorage.removeItem("partshub-language");
  render(<LanguageProvider><LanguageProbe/></LanguageProvider>);
  expect(screen.getByTestId("language")).toHaveAttribute("data-language","ar");
  expect(screen.getByTestId("language")).toHaveAttribute("data-direction","rtl");
 });
 it("keeps an explicitly saved English preference",()=>{
  localStorage.setItem("partshub-language","en");
  render(<LanguageProvider><LanguageProbe/></LanguageProvider>);
  expect(screen.getByTestId("language")).toHaveAttribute("data-language","en");
  expect(screen.getByTestId("language")).toHaveAttribute("data-direction","ltr");
 });
});
