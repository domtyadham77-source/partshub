export type UserRole = "customer" | "merchant" | "admin" | "super_admin";
export type UserStatus = "active" | "pending" | "suspended" | "disabled";
export type User = {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  role: UserRole;
  status: UserStatus;
  createdAt: string;\n  username?: string;\n  permissions?: string[];
};
export type AuthResponse = { user: User };
export type RegisterInput = { fullName: string; email: string; phone?: string; password: string; role: "customer" | "merchant"; businessType?: "parts_store"|"garage"|"maintenance_center"|"motorcycle_workshop" };
