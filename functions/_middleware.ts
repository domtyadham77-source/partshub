/**
 * ADMIN_ACCESS_PATH replaces the public /admin sign-in entry route.
 * It accepts a path segment or a slash-prefixed path, e.g. "my-private-entry".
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

  // Legacy /admin must never be an admin entry. For browser GET navigation,
  // serve the app's own branded Not Found page while preserving HTTP 404.
  if (url.pathname === "/admin" || url.pathname === "/admin/") {
    if (context.request.method === "GET" && context.request.headers.get("accept")?.includes("text/html")) {
      const response = await context.next();
      const contentType = response.headers.get("content-type") || "";
      if (contentType.includes("text/html")) {
        const headers = new Headers(response.headers);
        headers.set("cache-control", "no-store");
        headers.delete("content-length");
        headers.delete("content-encoding");
        headers.delete("etag");
        return new Response(response.body, {
          status: 404,
          statusText: "Not Found",
          headers
        });
      }
    }
    return new Response("Not Found", {
      status: 404,
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" }
    });
  }

  if (context.request.method !== "GET") return context.next();

  // Fail closed if the configured secret path is invalid.
  if (!adminPath) return context.next();

  // Serve the SPA at the configured secret path and pass that route to React
  // Router at runtime, keeping the secret path in the browser address bar.
  if (url.pathname === adminPath) {
    // Middleware runs before the static-asset fallback. Rewrite the secret
    // entry request to the SPA document explicitly so the asset lookup does
    // not try to find a physical file matching the private URL.
    const indexUrl = new URL("/index.html", url);
    const indexRequest = new Request(indexUrl.toString(), context.request);
    const response = await context.next(indexRequest);
    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("text/html")) return response;

    const html = await response.text();
    const runtimeScript = `<script>window.__PARTSHUB_ADMIN_ENTRY_PATH__=${JSON.stringify(adminPath)};</script>`;
    const updatedHtml = html.includes("</head>")
      ? html.replace("</head>", `${runtimeScript}</head>`)
      : `${runtimeScript}${html}`;
    const headers = new Headers(response.headers);
    headers.delete("content-length");
    headers.delete("content-encoding");
    headers.delete("etag");
    headers.set("cache-control", "no-store");
    return new Response(updatedHtml, {
      status: response.status,
      statusText: response.statusText,
      headers
    });
  }

  return context.next();
};
