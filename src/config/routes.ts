declare global {
  interface Window {
    __PARTSHUB_ADMIN_ENTRY_PATH__?: string;
  }
}

const configuredAdminEntryPath =
  typeof window !== "undefined" ? window.__PARTSHUB_ADMIN_ENTRY_PATH__ : undefined;

export const routes = {
  home: "/",
  cars: "/cars",
  motorcycles: "/motorcycles",
  workshops: "/workshops",
  product: (id: string) => `/products/${encodeURIComponent(id)}`,
  cart: "/cart",
  checkout: "/checkout",
  orders: "/orders",
  order: (id: string) => `/orders/${encodeURIComponent(id)}`,
  login: "/login",
  register: "/register",
  forgotPassword: "/forgot-password",
  account: "/account",
  favorites: "/favorites",
  notifications: "/notifications",
  support: "/support",
  merchant: "/merchant",
  // Cloudflare Pages injects the configured secret admin entry path at runtime.
  // Never expose /admin as the public sign-in entry.
  admin: configuredAdminEntryPath && configuredAdminEntryPath !== "/admin"
    ? configuredAdminEntryPath
    : "/"
};
