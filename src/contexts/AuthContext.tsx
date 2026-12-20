import { createContext,useCallback,useContext,useEffect,useMemo,useRef,useState,type ReactNode } from "react";
import type { RegisterInput,User } from "../types/user";
import { authService } from "../services/auth";
type AuthValue={user:User|null;loading:boolean;refresh:()=>Promise<void>;login:(email:string,password:string)=>Promise<User>;adminLogin:(username:string,password:string)=>Promise<User>;register:(input:RegisterInput)=>Promise<User>;logout:()=>Promise<void>};
const AuthContext=createContext<AuthValue|null>(null);
export function AuthProvider({children}:{children:ReactNode}){
 const [user,setUser]=useState<User|null>(null);const [loading,setLoading]=useState(true);const authVersion=useRef(0);
 const refresh=useCallback(async()=>{
  const version=authVersion.current;
  try{
   const staff=await authService.adminMe();
   if(authVersion.current!==version)return;
   if(staff.user){setUser(staff.user);return;}
   const result=await authService.me();
   if(authVersion.current===version)setUser(result.user);
  }catch{if(authVersion.current===version)setUser(null)}
  finally{if(authVersion.current===version)setLoading(false)}
 },[]);
 useEffect(()=>{void refresh()},[refresh]);
 const adminLogin=useCallback(async(username:string,password:string)=>{
  authVersion.current++;
  try{const result=await authService.adminLogin(username,password);setUser(result.user);return result.user}
  finally{setLoading(false)}
 },[]);
 const login=useCallback(async(email:string,password:string)=>{
  authVersion.current++;
  try{const result=await authService.login(email,password);setUser(result.user);return result.user}
  finally{setLoading(false)}
 },[]);
 const register=useCallback(async(input:RegisterInput)=>{
  authVersion.current++;
  try{const result=await authService.register(input);setUser(result.user);return result.user}
  finally{setLoading(false)}
 },[]);
 const logout=useCallback(async()=>{
  authVersion.current++;
  try{await Promise.allSettled([authService.logout(),authService.adminLogout()])}
  finally{setUser(null);setLoading(false)}
 },[]);
 const value=useMemo(()=>({user,loading,refresh,login,adminLogin,register,logout}),[user,loading,refresh,login,adminLogin,register,logout]);
 return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth(){const value=useContext(AuthContext);if(!value)throw new Error("useAuth must be used inside AuthProvider");return value;}
