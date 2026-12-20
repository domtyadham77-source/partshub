import { apiRequest } from "./api";
import type { AuthResponse, RegisterInput, User } from "../types/user";
export const authService = {
  me:()=>apiRequest<{user:User|null}>("/auth/me"),
  adminMe:()=>apiRequest<{user:User|null}>("/admin-auth/me"),
  login:(email:string,password:string)=>apiRequest<AuthResponse>("/auth/login",{method:"POST",body:{email,password}}),
  adminLogin:(username:string,password:string)=>apiRequest<AuthResponse>("/admin-auth/login",{method:"POST",body:{username,password}}),
  adminBootstrap:(input:{bootstrapToken:string})=>apiRequest<{success:true;accountId:string}>("/admin-auth/bootstrap",{method:"POST",body:input}),
  register:(input:RegisterInput)=>apiRequest<AuthResponse>("/auth/register",{method:"POST",body:input}),
  logout:()=>apiRequest<{success:true}>("/auth/logout",{method:"POST"}),
  adminLogout:()=>apiRequest<{success:true}>("/admin-auth/logout",{method:"POST"}),
  requestPasswordReset:(email:string)=>apiRequest<{accepted:true}>("/auth/forgot-password",{method:"POST",body:{email}}),
};
