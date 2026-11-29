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

  if (context.request.method !== "GET") return context.next();

  // Fail closed rather than expose the old entry if the configured path is invalid.
  if (configuredValue && !adminPath && (url.pathname === "/admin" || url.pathname === "/admin/")) {
    return new Response("Administrator entry path is misconfigured.", { status: 503 });
  }
  if (!adminPath) return context.next();

  // The old entry is replaced: requests to /admin go to the configured path.
  // Protected internal dashboard URLs (/admin/dashboard, etc.) are unchanged.
  if (url.pathname === "/admin" || url.pathname === "/admin/") {
    url.pathname = adminPath;
    return Response.redirect(url.toString(), 302);
  }

  // Serve the SPA at the secret path and pass the configured route to React
  // Router at runtime, keeping the secret path in the browser address bar.
  if (url.pathname === adminPath) {
    const response = await context.next();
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
    return new Response(updatedHtml, {
      status: response.status,
      statusText: response.statusText,
      headers
    });
  }

  return context.next();
};
