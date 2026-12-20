import type { D1DatabaseLike } from "./db/connection";

/** Runtime bindings supplied by the Cloudflare Pages Function environment. */
export interface Env {
  DB: D1DatabaseLike;
  ALLOWED_ORIGIN?: string;
  SESSION_TTL_DAYS?: string;
  ADMIN_ACCESS_PATH?: string;
  SUPER_ADMIN_USERNAME?: string;
  SUPER_ADMIN_PASSWORD?: string;
  SUPER_ADMIN_BOOTSTRAP_TOKEN?: string;
}

const json = (data: unknown, status = 200, headers: HeadersInit = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers },
  });
const fail = (status: number, code: string, message: string) =>
  json({ error: { code, message } }, status);

function corsHeaders(request: Request, env: Env) {
  const origin = request.headers.get("Origin");
  const allowed = (env.ALLOWED_ORIGIN || "").split(",").map(value => value.trim()).filter(Boolean);
  const headers = new Headers();
  if (origin && allowed.includes(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Access-Control-Allow-Credentials", "true");
    headers.set("Vary", "Origin");
  }
  headers.set("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  headers.set("Access-Control-Allow-Headers", "Content-Type");
  headers.set("Access-Control-Max-Age", "86400");
  return headers;
}

function secureHeaders(response: Response) {
  const headers = new Headers(response.headers);
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("X-Frame-Options", "DENY");
  headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

import { handleAuthRoute } from "./routes/auth";
import { handleAdminAuthRoute } from "./routes/admin-auth";
import { handleOrdersRoute } from "./routes/orders";
import { handleNotificationsRoute } from "./routes/notifications";
import { handleSupportRoute } from "./routes/support";
import { handleAdminRoute } from "./routes/admin";
import { handleMerchantRoute } from "./routes/merchants";
import { handleUploadsRoute } from "./routes/uploads";
import { handleProductsRoute } from "./routes/products";
import { handleCartRoute } from "./routes/cart";
import { handleFavoritesRoute } from "./routes/favorites";
import { handlePaymentsRoute } from "./routes/payments";
import { handleReviewsRoute } from "./routes/reviews";
import { handleCategoriesRoute } from "./routes/categories";
import { handleSearchRoute } from "./routes/search";
import { handleUsersRoute } from "./routes/users";
import { handleVehicleCatalogRoute } from "./routes/vehicleCatalog";

async function handle(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders(request, env) });
  if (url.pathname === "/api/health") return json({ data: { ok: true, service: "parts-hub-api" } });

  const origin = request.headers.get("Origin");
  const allowed = (env.ALLOWED_ORIGIN || "").split(",").map(value => value.trim()).filter(Boolean);
  if (origin && origin !== url.origin && !allowed.includes(origin)) {
    return fail(403, "ORIGIN_NOT_ALLOWED", "This origin is not allowed.");
  }

  const ordersResponse = await handleOrdersRoute(request, env);
  if (ordersResponse) return ordersResponse;
  const notificationsResponse = await handleNotificationsRoute(request, env);
  if (notificationsResponse) return notificationsResponse;
  const supportResponse = await handleSupportRoute(request, env);
  if (supportResponse) return supportResponse;
  const vehicleCatalogResponse = await handleVehicleCatalogRoute(request, env);
  if (vehicleCatalogResponse) return vehicleCatalogResponse;
  const adminResponse = await handleAdminRoute(request, env);
  if (adminResponse) return adminResponse;
  const merchantResponse = await handleMerchantRoute(request, env);
  if (merchantResponse) return merchantResponse;
  const uploadsResponse = await handleUploadsRoute(request, env);
  if (uploadsResponse) return uploadsResponse;
  const productsResponse = await handleProductsRoute(request, env);
  if (productsResponse) return productsResponse;
  const cartResponse = await handleCartRoute(request, env);
  if (cartResponse) return cartResponse;
  const favoritesResponse = await handleFavoritesRoute(request, env);
  if (favoritesResponse) return favoritesResponse;
  const paymentsResponse = await handlePaymentsRoute(request, env);
  if (paymentsResponse) return paymentsResponse;
  const reviewsResponse = await handleReviewsRoute(request, env);
  if (reviewsResponse) return reviewsResponse;
  const categoriesResponse = await handleCategoriesRoute(request, env);
  if (categoriesResponse) return categoriesResponse;
  const searchResponse = await handleSearchRoute(request, env);
  if (searchResponse) return searchResponse;
  const usersResponse = await handleUsersRoute(request, env);
  if (usersResponse) return usersResponse;
  const adminAuthResponse = await handleAdminAuthRoute(request, env);
  if (adminAuthResponse) return adminAuthResponse;
  const authResponse = await handleAuthRoute(request, env);
  if (authResponse) return authResponse;

  if (request.method !== "POST") return fail(405, "METHOD_NOT_ALLOWED", "Method not allowed.");
  try {
    await request.json();
  } catch {
    return fail(400, "INVALID_JSON", "Request body must be valid JSON.");
  }
  return fail(404, "NOT_FOUND", "Endpoint not found.");
}

export default {
  async fetch(request: Request, env: Env) {
    let response: Response;
    try {
      response = await handle(request, env);
    } catch (error) {
      console.error("parts_hub_request_failed", error);
      response = fail(500, "INTERNAL_ERROR", "The service could not complete this request. Please try again later.");
    }
    const cors = corsHeaders(request, env);
    const headers = new Headers(response.headers);
    cors.forEach((value, key) => headers.set(key, value));
    return secureHeaders(new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    }));
  },
};
