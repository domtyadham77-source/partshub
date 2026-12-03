# Branch synchronization record

The synchronization merge combines the current `main` and `preview` histories without resetting either branch.

## Resolved differences

- Keep Preview marketplace pages, Arabic/English language work, vehicle catalog and fitment migration, merchant/order privacy behavior, and Preview-specific API changes.
- Keep Production's Cloudflare-compatible PBKDF2 iteration setting and hardened administrator authentication implementation.
- Combine the secret admin-entry route with Preview's existing customer login/register/forgot-password routes.
- Preserve the Cloudflare Pages middleware behavior that returns 404 for the legacy public `/admin` entry while retaining the configured `ADMIN_ACCESS_PATH` entry.
- Keep internal protected dashboard routes under `/admin/*`.

## Environment separation

This repository merge changes code only. It does not copy or modify:
- Preview or Production D1 databases or bindings.
- Cloudflare Pages variables or encrypted Secrets.
- R2 bindings or storage configuration.

Preview must be deployed and smoke-tested before promoting the exact same synchronized commit to Production.
