import { apiRequest } from "./api";
export type AdminMerchant={id:string;store_name:string;description:string;contact_phone:string|null;business_type:string;city:string;area:string;status:string;created_at:string;full_name:string;email:string};
export const adminService={
 overview:()=>apiRequest<{users:number;pendingMerchants:number;products:number}>("/admin/overview"),
 reports:()=>apiRequest<{orderCount:number;grossOrderValuePiasters:number;paidOrderValuePiasters:number;pendingOrders:number;deliveredOrders:number;activeMerchants:number;openSupportTickets:number}>("/admin/reports"),
 merchants:(status="pending")=>apiRequest<{items:AdminMerchant[]}>(`/admin/merchants?status=${encodeURIComponent(status)}`),
 setMerchantStatus:(id:string,status:"active"|"rejected"|"suspended")=>apiRequest<{success:true;status:string}>(`/admin/merchants/${encodeURIComponent(id)}/status`,{method:"POST",body:{status}}),
 products:(status="draft")=>apiRequest<{items:Array<{id:string;name:string;category:string;fitment:string;oemPartNumber:string;description:string;pricePiasters:number;stockQuantity:number;seller:string;fitments:Array<{id:string;make_name:string;model_name:string;generation_name:string;year_from:number;year_to:number;engine_name:string|null;engine_cc:number|null;engine_code:string;verification_status:string;verification_source_title:string;verification_source_url:string;verification_notes:string}>}>}>(`/admin/products?status=${encodeURIComponent(status)}`),
 setProductStatus:(id:string,status:"active"|"archived")=>apiRequest<{success:true;status:string}>(`/admin/products/${encodeURIComponent(id)}/status`,{method:"POST",body:{status}}),
 setFitmentVerification:(id:string,input:{verificationStatus:"confirmed"|"unverified"|"incompatible";sourceTitle?:string;sourceUrl?:string;notes?:string})=>apiRequest<{success:true;verificationStatus:string}>(`/admin/product-fitments/${encodeURIComponent(id)}/verification`,{method:"POST",body:input}),
 users:(q="")=>apiRequest<{items:Array<{id:string;full_name:string;email:string;phone:string|null;role:string;status:string;created_at:string}>}>(`/admin/users?q=${encodeURIComponent(q)}`),
 setUserStatus:(id:string,status:"active"|"suspended")=>apiRequest<{success:true;status:string}>(`/admin/users/${encodeURIComponent(id)}`,{method:"POST",body:{status}}),
 categories:()=>apiRequest<{items:Array<{id:string;nameAr:string;nameEn:string;slug:string;appliesTo:string}>}>("/categories"),
 createCategory:(input:{nameAr:string;nameEn:string;slug:string;appliesTo:string})=>apiRequest<{success:true;id:string}>("/admin/product-categories",{method:"POST",body:input}),
 createSubcategory:(input:{categoryId:string;nameAr:string;nameEn:string;slug:string})=>apiRequest<{success:true;id:string}>("/admin/product-subcategories",{method:"POST",body:input}),
 updateCategory:(id:string,input:{nameAr:string;nameEn:string;slug:string})=>apiRequest<{success:true}>("/admin/product-categories/"+encodeURIComponent(id),{method:"PATCH",body:input}),
 updateSubcategory:(id:string,input:{nameAr:string;nameEn:string;slug:string})=>apiRequest<{success:true}>("/admin/product-subcategories/"+encodeURIComponent(id),{method:"PATCH",body:input}),
 disableCategory:(id:string)=>apiRequest<{success:true}>(`/admin/product-categories/${encodeURIComponent(id)}`,{method:"DELETE"}),
 disableSubcategory:(id:string)=>apiRequest<{success:true}>(`/admin/product-subcategories/${encodeURIComponent(id)}`,{method:"DELETE"}),
 orders:(status="")=>apiRequest<{items:Array<{id:string;order_number:string;status:string;total_piasters:number;created_at:string;customer_name:string;store_name:string}>}>(`/admin/orders?status=${encodeURIComponent(status)}`),
};
