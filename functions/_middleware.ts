/**
 * Resolve the configured secret admin entry path before Pages serves the SPA.
 * ADMIN_ACCESS_PATH accepts either "my-secret-path" or "/my-secret-path".
 */
interface Env {
  ADMIN_ACCESS_PATH?: string;
}

function configuredAdminPath(value?: string): string | null {
  const raw = (value || "").trim();
  if (!raw) return null;
  const path = raw.startsWith("/") ? raw : `/${raw}`;
  if (!/^\/[A-Za-z0-9._~-]+(?:\/[A-Za-z0-9._~-]+)*$/.test(path)) return null;
  if (path === "/admin" || path.startsWith("/admin/") || path === "/api" || path.startsWith("/api/")) return null;
  if (path.split("/").some(segment => segment === "." || segment === "..")) return null;
  return path;
}

export const onRequest: PagesFunction<Env> = async context => {
  const url = new URL(context.request.url);
  const configuredValue = (context.env.ADMIN_ACCESS_PATH || "").trim();
  const adminPath = configuredAdminPath(configuredValue);

  if (context.request.method !== "GET") return context.next();
  // A configured but invalid secret path must never silently expose /admin.
  if (configuredValue && !adminPath && (url.pathname === "/admin" || url.pathname === "/admin/")) {
    return new Response("Administrator entry path is misconfigured.", { status: 503 });
  }
  if (!adminPath) return context.next();

  // The configured path is an entry alias. Redirect to the actual React
  // Router path so the SPA recognizes it (the browser's URL is otherwise
  // still the secret path and React Router would render its NotFound route).
  // Admin access remains protected by ADMIN_PASSWORD and the server session.
  if (url.pathname === adminPath) {
    url.pathname = "/admin";
    return Response.redirect(url.toString(), 302);
  }

  // Do not redirect /admin back to the secret path: that creates a routing
  // loop and makes the admin page appear as NotFound.
  return context.next();
};
