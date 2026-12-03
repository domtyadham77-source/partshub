# Parts Hub — Professional Marketplace Upgrade Plan

**Working branch:** `preview`  
**Baseline commit inspected:** `d4311cca72042b7e53d180afde28941493f11816`  
**Policy:** Preview-first. Production/main and production D1/R2 are not to be changed during this work.

## Goals

Turn Parts Hub into an Egypt-focused automotive marketplace where customers can find correctly compatible parts, merchants can operate sustainable online stores, and administrators can operate and audit the whole marketplace.

Preserve the existing visual identity and current working pages. Extend existing React + TypeScript + Vite + Cloudflare Pages Functions + D1 architecture. Do not introduce PHP, replace the frontend framework, or create a separate image Worker without a demonstrated need.

## Verified baseline findings

- Frontend uses React 18, TypeScript 5.6, Vite, React Router and Vitest.
- API is implemented in TypeScript under `worker/src/routes` and served by the existing Pages Functions adapter. The `worker` folder name does not mean the normal Pages deployment is a separate Worker.
- D1 migrations already define `vehicle_makes`, `vehicle_models`, `vehicle_engine_variants`, and `product_fitments` (migration 0012), including source title/URL and a verified/needs-confirmation status.
- Search endpoint `GET /api/search` currently performs basic LIKE matching on name, fitment, SKU and description and returns a capped list. The frontend search service currently loads the product list and filters locally; CatalogPage also filters and groups locally.
- Existing product list endpoint is capped (max 48) and does not expose the full requested server-side filter/sort/pagination contract.
- Product images are currently stored as BLOBs in D1. Migration 0012 upgraded the gallery to multiple images, but the bytes remain in D1. The upload route stores images in D1 and current public image route reads the BLOB from D1.
- The schema has an audit_logs table, but the reviewed admin API does not yet provide a complete audit-log administration/retention workflow.
- Merchant dashboard currently shows placeholder dashes for active listings and open orders. Existing product/order management is a foundation, not a complete merchant business suite.
- Existing order flow supports cash on delivery and merchant-specific order splitting. Shipping fee is currently stored as zero at order creation; tracking, returns and refund workflows need completion.
- Existing review table has unique product/user and rating constraints; the reviewed schema does not itself prove verified-purchase enforcement.

## Architecture decisions

1. Keep React + TypeScript + Vite.
2. Keep Cloudflare Pages and Pages Functions for the current deployment.
3. Keep D1 for structured records and relationships only; do not store image binaries in D1.
4. Use Cloudflare R2 Standard as the initial image/object store, with separate Preview and Production buckets and bindings. Pages Functions will authorize uploads and reads. Store only object key, owner, product relation, MIME type, byte size, checksum, dimensions, visibility and timestamps in D1.
5. Evaluate Cloudflare Images transformations for responsive thumbnails/optimized delivery from R2. Do not assume Cloudflare Images hosted storage is free; verify current account pricing before enabling paid hosted storage.
6. Use server-side filtering, sorting and cursor pagination for catalog/search. Never fetch a capped page and then pretend it is the full result set.
7. Use database migrations only; never drop/recreate existing production tables as a shortcut.
8. Separate Preview and Production bindings, secrets, D1 databases and R2 buckets. No production mutation without explicit release approval.

## Search and catalog requirements

- Debounced autocomplete with keyboard accessibility, cancellation/stale-response protection, and a minimum query length.
- Arabic/English normalization: normalize alef variants, ya/alef-maqsura, Arabic diacritics/tatweel, whitespace, and Arabic-Indic/Persian digits; preserve original display values.
- Search product names, descriptions, seller/store names, SKU, OEM numbers, manufacturer part numbers, alternate/cross-reference part numbers, and structured vehicle catalog fields.
- Exact/high-priority part-number matching before fuzzy text matches.
- Optional aliases/synonyms for Arabic and English part names (admin-managed).
- Filters: category, make, model, model year, engine variant/code, CC range, transmission, trim, compatibility verification, merchant, availability, minimum price and maximum price.
- Sort: relevance, price ascending, price descending, newest, and popularity only after a trustworthy sales metric is defined.
- Server-side pagination with stable ordering and cursor; URL query parameters preserve filter state and can be shared.
- Add indexes and/or FTS5 only after verifying D1/SQLite support and measuring representative queries.
- Return result count/hasMore and clear empty/loading/error states.

## Vehicle fitment requirements

- Admin-managed makes, models, generations, year ranges, engine variants, engine codes, CC, fuel type, transmission and trim.
- Product can fit multiple vehicles/engine variants.
- Product identifiers: seller SKU, OEM number, manufacturer part number, and alternate/cross-reference numbers with identifier type and source.
- Fitment record includes year/trim/engine scope, verification state, source title, source URL, source organization, evidence note, verifier and verification timestamp.
- Distinguish verified fitment from merchant-supplied/unverified claims; never label uncertain fitment as guaranteed.
- Support Egypt-market variants and import-market differences.
- Preserve the current legacy free-text fitment field during migration; backfill only when data can be mapped safely.

## Image and file storage requirements

- Migrate existing D1 BLOB images to R2 with an idempotent, resumable migration and checksum verification before deleting any old BLOB.
- Upload authorization: authenticated active merchant, product ownership, file size limit, MIME allowlist plus actual file-signature validation, safe generated object keys, rate limits, and upload count limits.
- Support multiple images per listing, ordering, primary image, replacement, removal, and orphan cleanup.
- Generate/use thumbnail, card, detail and zoom variants; prefer WebP/AVIF where supported and preserve a safe fallback.
- Use immutable object keys or versioned keys so cache invalidation is predictable.
- Private draft images must not be publicly readable; public images only for approved active listings.
- Configure separate Preview/Production R2 buckets. Do not put credentials in source code.
- D1 stores metadata only, not bytes or base64 data.

## Merchant online-store requirements

- Store profile, logo/banner, contact and business information, store status and public storefront.
- Live metrics: listings, active/out-of-stock/low-stock items, orders by status, gross sales, net sales, fees/commission, refunds, pending settlement and available balance.
- Per-product analytics: impressions, product views, add-to-cart events, conversion, units sold, revenue, return rate and stock alerts.
- Inventory adjustments with history; low-stock thresholds; reservation/decrement rules preventing overselling.
- Transparent commission schedule shown before merchant activation and in each order/settlement statement. Commission rate, calculation base, effective date and taxes/fees must be explicit and admin-configurable. Merchants must accept the terms; no hidden deductions.
- Subscription plans, trial dates, renewal/expiry state, invoices and grace periods. Subscription charges must be distinct from sales commission.
- Merchant ledger: immutable credit/debit entries, order proceeds, commission, shipping adjustments, refunds, chargebacks and payouts.
- Settlement batches, payout status, payout references, downloadable statements and reconciliation.
- Product management, bulk import/export (CSV), drafts, approval state and listing-quality feedback.
- Merchant notifications for new orders, stock, returns, settlement and subscription events.

## Admin operations requirements

- Manage customers, merchants, workshops, staff roles and granular permissions.
- Manage vehicle catalog and fitment verification.
- Manage categories, product moderation, listing attributes and identifier aliases.
- Manage commission plans, subscription plans, discounts, coupons, campaigns and promotion schedules.
- Manage shipping providers, service areas, rate tables, COD rules, tracking integrations and failed-delivery exceptions.
- Manage orders, cancellations, returns, refunds, disputes and customer/merchant communication.
- Manage settlement runs, merchant balances, platform revenue, refunds and reconciliation.
- Manage reviews, verified-purchase moderation, reports and abuse.
- Feature flags, public settings, maintenance mode, announcement banners and notification templates.
- Admin dashboard with operational, marketplace, financial, merchant and product analytics.
- Every privileged mutation records actor, action, entity, timestamp, safe before/after summary, request/correlation ID and IP hash where appropriate. Never log passwords, tokens, payment secrets or unnecessary personal data.

## Audit logs and data lifecycle

- Do not let operational logs grow without limits, but do not let an admin silently erase financial evidence or security history.
- Classify records: legally/financially important (orders, ledger, settlements, refunds, disputes, verified reviews), security/audit records, notifications, analytics events, temporary upload records and cache.
- Financial ledger entries and order history are append-only; corrections use compensating entries, not destructive edits.
- Audit logs are append-only for ordinary admins. Provide authorized export and a configurable retention policy approved by the owner; purge only eligible low-risk records after retention, with a recorded purge job summary.
- Notifications can be deleted/expired after a configurable period; analytics events can be aggregated then expired; temporary/orphan files can be cleaned after a grace period.
- Admin can filter, export and schedule cleanup jobs. A destructive purge requires a preview/count, confirmation, and audit entry.
- Use batched cleanup jobs, indexes on timestamps, and bounded deletion sizes to avoid D1 execution limits.
- Keep backups and recovery procedures; retention policy must not conflict with legal/accounting requirements.

## Customer commerce requirements

- Multi-merchant cart and order split with immutable price/product/merchant snapshots.
- Accurate shipping quote by origin merchant, destination area, parcel weight/dimensions, provider and COD fee. Show shipping and all fees before final confirmation.
- Payment provider abstraction: COD initially; card/wallet integration later through an adapter, with secrets and webhook signature validation. No provider activated until fees, settlement schedule and Egypt availability are assessed.
- Shipment creation, tracking number, status timeline, provider webhook verification and customer notifications.
- Cancellation rules by order state; return/refund request, reason, evidence, eligibility windows, admin review and merchant response.
- Prevent overselling through atomic conditional stock updates/reservations and expiry/release handling.
- Coupons and campaigns managed by admin: fixed/percentage discount, eligible categories/products/merchants/customer segments, usage limits, minimum basket, start/end dates, stacking rules and budget caps.
- Verified-purchase reviews only after qualifying delivered orders; one review per purchased product/order policy, moderation and abuse controls.
- Product comparison, favorites, recently viewed, saved vehicles, reorder, invoices, support tickets and order issue reporting.

## Delivery phases

### Phase 0 — Baseline audit and safety
- Verify branch head and deployment mapping.
- Inventory all routes, services, pages, migrations, bindings and secrets (without exposing secret values).
- Run frontend build/tests and Worker typecheck/tests.
- Check migration sequence and schema drift between Preview D1 and migrations.
- Fix critical auth/authorization and data-integrity defects before feature work.
- Record baseline screenshots and preserve visual behavior.

### Phase 1 — Search/catalog foundation
- Normalize query inputs.
- Implement autocomplete endpoint.
- Implement server-side search/filter/sort/cursor pagination.
- Update catalog UI and URL state.
- Add tests for Arabic/English, identifiers, filters, sorting, pagination and access boundaries.

### Phase 2 — Vehicle/part data model
- Extend the existing vehicle tables rather than duplicate them.
- Add structured identifiers and source/evidence fields.
- Add admin CRUD and multi-vehicle product fitment UI.
- Add validation and verified/unverified states.

### Phase 3 — R2 image migration
- Create separate Preview R2 bucket and binding.
- Implement authorized upload/read/delete and metadata.
- Migrate existing BLOBs idempotently and verify checksums.
- Switch UI delivery to optimized R2-backed URLs.
- Only after verification, remove legacy image BLOB storage in a later migration.

### Phase 4 — Merchant business suite
- Dashboard metrics, product analytics, inventory, commission transparency, subscriptions, ledger and settlements.

### Phase 5 — Admin control center
- Vehicle catalog, fitment, commissions, plans, shipping, campaigns, returns/disputes, audit-log viewer and retention controls.

### Phase 6 — Customer commerce and logistics
- Shipping quotes, order state machine, stock reservation, shipment tracking, cancellation/returns/refunds, coupon engine, verified reviews and payment-provider adapter.

### Phase 7 — Performance, accessibility and localization
- Image variants, caching, query/index tuning, responsive performance, keyboard accessibility, Arabic/English parity, RTL/LTR and SEO.

### Phase 8 — Quality, security and release
- Unit, integration and end-to-end tests; authorization matrix; concurrency and failure tests; backup/restore drill; Preview acceptance.
- Production release only after explicit approval.

## Definition of done

A feature is not complete because a page or endpoint exists. It is complete only when:
1. Database migration is safe and tested against an isolated Preview database.
2. API enforces authorization and validates input server-side.
3. UI is connected to real persisted data.
4. Loading, empty, success and error states work.
5. Arabic and English, RTL and LTR are checked.
6. Tests cover normal, invalid, unauthorized and concurrent cases.
7. No regression to existing storefront, cart, orders, merchant or admin flows.
8. Preview is verified before any Production release.
