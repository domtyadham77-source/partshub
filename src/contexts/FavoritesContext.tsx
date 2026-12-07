import {createContext,useContext,useEffect,useMemo,useState,type ReactNode} from "react";
import {useAuth} from "./AuthContext";
import {apiRequest} from "../services/api";
type FavoritesValue={ids:string[];isFavorite:(id:string)=>boolean;toggleFavorite:(id:string)=>void;clear:()=>void};
const FavoritesContext=createContext<FavoritesValue|null>(null);
const KEY="partshub.favorites.v1";
export function FavoritesProvider({children}:{children:ReactNode}){
 const {user}=useAuth();const [ids,setIds]=useState<string[]>([]);
 useEffect(()=>{let active=true;if(user){apiRequest<{productIds:string[]}>("/favorites").then(result=>{if(active)setIds(result.productIds)}).catch(()=>{if(active)setIds([])});}else{try{const raw=localStorage.getItem(KEY);setIds(raw?JSON.parse(raw) as string[]:[])}catch{setIds([])}}return()=>{active=false}},[user?.id]);
 useEffect(()=>{if(!user){try{localStorage.setItem(KEY,JSON.stringify(ids))}catch{/* Storage unavailable. */}}},[ids,user?.id]);
 const value=useMemo(()=>({ids,isFavorite:(id:string)=>ids.includes(id),toggleFavorite:(id:string)=>{const exists=ids.includes(id);setIds(current=>exists?current.filter(item=>item!==id):[...current,id]);if(user){const action=exists?"DELETE":"POST";void apiRequest("/favorites/"+encodeURIComponent(id),{method:action}).catch(()=>apiRequest<{productIds:string[]}>("/favorites").then(result=>setIds(result.productIds)).catch(()=>{}));}},clear:()=>{const previous=ids;setIds([]);if(user)void Promise.all(previous.map(id=>apiRequest("/favorites/"+encodeURIComponent(id),{method:"DELETE"}))).catch(()=>apiRequest<{productIds:string[]}>("/favorites").then(result=>setIds(result.productIds)).catch(()=>{}));else try{localStorage.removeItem(KEY)}catch{/* Storage unavailable. */}}}),[ids,user]);
 return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}
export function useFavorites(){const value=useContext(FavoritesContext);if(!value)throw new Error("useFavorites must be used inside FavoritesProvider");return value;}
