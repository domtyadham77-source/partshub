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

  // The secret entry URL serves the existing React admin sign-in route
  // without changing the URL shown in the browser.
  if (url.pathname === adminPath) {
    url.pathname = "/admin";
    return context.next(new Request(url.toString(), context.request));
  }

  // Keep the conventional entry route from being a shortcut. Internal
  // authenticated routes such as /admin/dashboard continue to work.
  if (url.pathname === "/admin" || url.pathname === "/admin/") {
    url.pathname = adminPath;
    return Response.redirect(url.toString(), 302);
  }

  return context.next();
};
