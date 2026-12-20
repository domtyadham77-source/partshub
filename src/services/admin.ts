import { apiRequest } from "./api";
export type AdminMerchant={id:string;store_name:string;description:string;contact_phone:string|null;business_type:string;city:string;area:string;status:string;created_at:string;full_name:string;email:string};
export const adminService={
 overview:()=>apiRequest<{users:number;pendingMerchants:number;products:number}>("/admin/overview"),
 reports:()=>apiRequest<{orderCount:number;grossOrderValuePiasters:number;paidOrderValuePiasters:number;pendingOrders:number;deliveredOrders:number;activeMerchants:number;openSupportTickets:number}>("/admin/reports"),
 merchants:(status="pending")=>apiRequest<{items:AdminMerchant[]}>(`/admin/merchants?status=${encodeURIComponent(status)}`),
 setMerchantStatus:(id:string,status:"active"|"rejected"|"suspended")=>apiRequest<{success:true;status:string}>(`/admin/merchants/${encodeURIComponent(id)}/status`,{method:"POST",body:{status}}),
 products:(status="draft")=>apiRequest<{items:Array<{id:string;name:string;category:string;fitment:string;description:string;pricePiasters:number;stockQuantity:number;seller:string}>}>(`/admin/products?status=${encodeURIComponent(status)}`),
 setProductStatus:(id:string,status:"active"|"archived")=>apiRequest<{success:true;status:string}>(`/admin/products/${encodeURIComponent(id)}/status`,{method:"POST",body:{status}}),
 users:(q="")=>apiRequest<{items:Array<{id:string;full_name:string;email:string;phone:string|null;role:string;status:string;created_at:string}>}>(`/admin/users?q=${encodeURIComponent(q)}`),
 setUserStatus:(id:string,status:"active"|"suspended")=>apiRequest<{success:true;status:string}>(`/admin/users/${encodeURIComponent(id)}`,{method:"POST",body:{status}}),
 resetUserPassword:(id:string,password:string)=>apiRequest<{success:true;id:string;sessionsRevoked:true}>(`/admin/users/${encodeURIComponent(id)}/password`,{method:"POST",body:{password}}),
 orders:(status="")=>apiRequest<{items:Array<{id:string;order_number:string;status:string;total_piasters:number;created_at:string;customer_name:string;store_name:string}>}>(`/admin/orders?status=${encodeURIComponent(status)}`),
 categories:()=>apiRequest<{items:Array<{id:string;nameAr:string;nameEn:string;slug:string;appliesTo:string}>}>("/categories"),
 createCategory:(input:{nameAr:string;nameEn:string;slug:string;appliesTo:string})=>apiRequest<{success:true;id:string}>("/admin/product-categories",{method:"POST",body:input}),
 updateCategory:(id:string,input:Record<string,unknown>)=>apiRequest<{success:true}>("/admin/product-categories/"+encodeURIComponent(id),{method:"PATCH",body:input}),
 disableCategory:(id:string)=>apiRequest<{success:true}>("/admin/product-categories/"+encodeURIComponent(id),{method:"DELETE"}),
 createSubcategory:(input:{categoryId:string;nameAr:string;nameEn:string;slug:string})=>apiRequest<{success:true;id:string}>("/admin/product-subcategories",{method:"POST",body:input}),
 updateSubcategory:(id:string,input:Record<string,unknown>)=>apiRequest<{success:true}>("/admin/product-subcategories/"+encodeURIComponent(id),{method:"PATCH",body:input}),
 disableSubcategory:(id:string)=>apiRequest<{success:true}>("/admin/product-subcategories/"+encodeURIComponent(id),{method:"DELETE"}),
};

export type AdminPermission="dashboard.view"|"users.view"|"users.manage"|"orders.view"|"reports.view"|"notifications.view"|"notifications.send"|"support.view"|"support.manage"|"products.view"|"products.manage"|"merchants.view"|"merchants.manage"|"catalog.view"|"catalog.manage";
export type AdminAccount={id:string;username:string;full_name:string;role:"super_admin"|"admin";status:"active"|"disabled";created_at:string;last_login_at:string|null;permissions:AdminPermission[]};
export const administratorService={
 list:()=>apiRequest<{items:AdminAccount[];availablePermissions:AdminPermission[]}>("/admin/accounts"),
 create:(input:{username:string;fullName:string;password:string;permissions:AdminPermission[]})=>apiRequest<{id:string;username:string;fullName:string;role:"admin";status:"active";permissions:AdminPermission[]}>("/admin/accounts",{method:"POST",body:input}),
 update:(id:string,input:{fullName?:string;status?:"active"|"disabled";password?:string;permissions?:AdminPermission[]})=>apiRequest<{success:true;id:string}>(`/admin/accounts/${encodeURIComponent(id)}`,{method:"POST",body:input}),
};
