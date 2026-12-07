import {useEffect,useState} from "react";
import {Link} from "react-router-dom";
import MainLayout from "../components/layout/MainLayout";
import ProductGrid from "../components/products/ProductGrid";
import {useFavorites} from "../contexts/FavoritesContext";
import {productsService} from "../services/products";
import type {Product} from "../types/product";
export default function FavoritesPage(){
 const {ids,clear}=useFavorites();const [saved,setSaved]=useState<Product[]>([]);const [loading,setLoading]=useState(false);
 useEffect(()=>{let active=true;if(!ids.length){setSaved([]);return;}setLoading(true);Promise.all(ids.map(id=>productsService.get(id).catch(()=>null))).then(rows=>{if(active)setSaved(rows.filter((x):x is Product=>!!x))}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[ids]);
 return <MainLayout><section className="catalog-route"><span className="eyebrow">YOUR GARAGE LIST</span><h1>Saved parts.</h1><p>Keep the parts you want to compare close at hand.</p>{loading?<div className="catalog-state">Loading saved parts…</div>:saved.length?<><div className="results-line"><span>{saved.length} saved listings</span><button className="clear-favorites" onClick={clear}>Clear saved list</button></div><ProductGrid products={saved}/></>:<div className="cart-empty"><h2>No saved parts yet</h2><p>Tap the heart on a product to save it here.</p><Link className="ph-link-button" to="/">Explore marketplace</Link></div>}</section></MainLayout>;
}
