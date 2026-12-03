# Parts Hub — Cloudflare Pages admin entry setup

Parts Hub remains hosted on Cloudflare Pages. The API continues to run through the existing Pages Functions adapter; no separate Worker is required.

## Preview first

In Cloudflare Pages → Settings → Variables and Secrets, configure these values for the **Preview** environment:

- `ADMIN_EMAIL`: the existing Super Admin sign-in email.
- `ADMIN_PASSWORD`: encrypted Secret for the existing administrator password.
- `ADMIN_ACCESS_PATH`: encrypted Secret or protected variable containing a private path segment, for example `my-private-control-path` (without the domain; a leading slash is optional).

Keep the Pages D1 binding named `DB` connected to the **Preview D1 database only**. Do not copy Production database IDs or bindings into Preview.

After setting or changing the values, redeploy Preview. Open the Preview domain followed by the configured `ADMIN_ACCESS_PATH`.

## Route behavior and security

- The configured path serves the existing administrator sign-in page.
- The legacy public `/admin` entry returns HTTP 404; it does **not** redirect to the secret path.
- Internal authenticated dashboard routes such as `/admin/dashboard` remain unchanged.
- The path is not authentication. The existing server-side password check, session cookie, and role checks remain required.
- Public registration remains disabled by the current API. This synchronization does not introduce employee-admin creation or multi-admin permissions; those belong to the later Admin & Staff Management phase.

## Production

Only after Preview has been tested, configure the same variable names separately in the **Production** environment, using the Production D1 binding and Production-specific secrets. Never share D1 bindings or secret values between the two environments.
