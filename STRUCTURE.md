# SWare Project Structure

> Last inspected: 2026-12-24. Repository root is the directory containing this file (`package.json` name `SWare`).
> This document describes the repository as it actually exists, not an idealized Medusa setup.

---

## 1. Project Overview

SWare is a full-stack e-commerce monorepo built on Medusa.js v2 (`@medusajs/medusa` 2.25.3) with a Next.js 16 App Router storefront.

- **Workspace tool:** Turborepo (`turbo` ^2.0.14), npm workspaces (`apps/**`).
- **Package manager:** npm (`packageManager: npm@11.20.0`, `package-lock.json` present). The README still mentions pnpm, but npm is authoritative here. Do not introduce a second lockfile.
- **Runtime:** Node `>=22.23.4` (verified locally: Node v26.13.1, npm 11.20.0).
- **Apps:**
  - `apps/backend` — `@dtc/backend`, Medusa application (API + Admin). Development port `9000`, Admin at `/app`.
  - `apps/storefront` — `@dtc/storefront`, Next.js storefront. Development port `8000`.
- **Docs present:**
  - `AGENTS.md` — primary agent instructions.
  - `CLAUDE.md` — points to `AGENTS.md`.
  - `README.md` — upstream Medusa DTC Starter README (parts are stale; see Known Limitations).
  - `RE-DESIGN.md` — SWare storefront redesign blueprint (visual/UX specification). Implemented in `apps/storefront` (see §4.8).
  - `DEPLOY-VERCEL.md` — Vercel storefront + Node backend/admin + Supabase + Cloudflare deployment guide.
  - `STRUCTURE.md` — this file.
  - `changelogs/` — sequential root-level task changelogs (`0001.txt`, ...); mandatory policy in `AGENTS.md`.
- **Git:** no `.git` directory observed in the workspace.

Backend is a Medusa v2 installation with default commerce modules, a custom product search index, region policy metadata helpers, an Indonesia/IDR seed, a digital-services catalog seed (4 products / 3 categories / 30 variants), a custom QRIS payment module (`src/modules/qris`) with payment proof upload/confirmation, workflows, an expiry job, Store/Admin APIs and Admin UI, a custom `cloud` module for Cloud Storage files (eligible products/options, blocked customers, protected downloads, activity history), and a custom `hub` module for SWare Hub projects (icon + preview images, admin CRUD, public Store API), and a custom `snode` module for SNode Server management (Spek Config presets, server lifecycle actions, expiry auto-suspend). Storefront is the Medusa Next.js starter extended with an Indonesian Modern Brutalist-Tech landing homepage, InstantSearch product listing, SWare Hub project list/detail pages, UCP/MCP agent endpoints, product Markdown responses, store-policy pages, SEO/structured data, locale/currency support, digital-only checkout, manual QRIS payment UI with payment proof, Digital Downloads, and Stripe/Adyen payment UI.

---

## 2. Verified Directory Tree

Build artifacts, `node_modules`, `.medusa`, `.next`, `dist`, and `tsconfig.tsbuildinfo` omitted.

```text
SWare/
├── AGENTS.md
├── CLAUDE.md
├── LICENSE
├── README.md
├── RE-DESIGN.md
├── STRUCTURE.md
├── changelogs/                       # One sequential .txt per completed task (0001.txt, ...)
├── .gitignore
├── .npmrc
├── eslint.config.ts                  # Root ESLint: @medusajs/eslint-plugin recommended
├── package.json                      # Root npm workspace + Turbo scripts
├── package-lock.json
├── turbo.json
└── apps/
    ├── backend/
    │   ├── .env                      # Local env (never commit/expose)
    │   ├── .env.template
    │   ├── .gitignore
    │   ├── README.md
    │   ├── eslint.config.ts
    │   ├── instrumentation.ts        # Commented-out OpenTelemetry example
    │   ├── jest.config.js
    │   ├── medusa-config.ts
    │   ├── package.json
    │   ├── tsconfig.json
    │   ├── integration-tests/setup.js
    │   └── src/
     │       ├── admin/                # QRIS settings, order widgets, Cloud Storage, SWare Hub, Testimoni/Report, Quick Replies, Overview (analytics + AI chat + Smart Monitoring), Automation (AI/n8n + Skills), SNode Server, Spek Config
    │       ├── api/
    │       │   ├── README.md
    │       │   ├── middlewares.ts    # search middleware, QRIS/cloud validators, optional customer auth, multer upload middleware (single + multi-field), feedback route auth
    │       │   ├── utils/{actor,upload}.ts   # admin actor lookup, single/multi memory upload
    │       │   ├── admin/custom/route.ts   # GET 200 placeholder
    │       │   ├── admin/qris/{settings,settings/preview,orders/[order_id],orders/[order_id]/status,orders/[order_id]/note,orders/[order_id]/proof}/route.ts
    │       │   ├── admin/cloud/{utils,validators}.ts + files/route.ts, files/[id]/{route,status/route,download/route}.ts
    │       │   ├── admin/hub/projects/route.ts, projects/[id]/{route,icon/route,images/[imageId]/route}.ts
    │       │   ├── admin/testimonials/route.ts, testimonials/[id]/{route,reply/route}.ts
    │       │   ├── admin/help-reports/route.ts, help-reports/[id]/status/route.ts
    │       │   ├── admin/quick-replies/{route,utils,reorder/route,[id]/route}.ts
    │       │   ├── admin/overview/{analytics/route,monitoring/route,monitoring/scan/route,monitoring/test/route}.ts
    │       │   ├── admin/agent/{utils.ts,sessions/{route,[id]/route,[id]/messages/route}.ts}
    │       │   ├── admin/automation/{settings/route,skills/{route,[id]/route}}.ts
    │       │   ├── store/custom/route.ts   # GET 200 placeholder
    │       │   ├── store/qris/{config,orders/[order_id],orders/[order_id]/{cancel,proof,confirm,downloads,downloads/[file_id]}}/route.ts
    │       │   ├── store/hub/projects/route.ts, projects/[handle]/{route,icon/route,images/[imageId]/route}.ts
    │       │   ├── store/feedback/utils.ts
    │       │   ├── store/testimonials/{route,preview/route,order/[order_id]/route}.ts
    │       │   └── store/help-reports/route.ts
    │       ├── jobs/expire-qris-payments.ts   # Every-minute QRIS expiry job
    │       ├── jobs/snode-expire-servers.ts  # Every-15-minute SNode expiry auto-suspend
    │       ├── jobs/stock-monitoring.ts      # Every-15-minute stock scan -> Smart Monitoring events
    │       ├── lib/{region-store-policies,storage,file-validation}.ts
    │       ├── links/README.md       # No custom links implemented
    │       ├── migration-scripts/
    │       │   ├── initial-data-seed.ts
    │       │   ├── region-store-policies.ts
    │       │   ├── indonesia-idr.ts  # Idempotent IDR currency / Indonesia region / prices setup
    │       │   ├── qris-settings.ts  # Idempotent QRIS settings seed
    │       │   ├── hub-projects.ts   # Idempotent seed of the 8 SWare Hub projects
    │       │   └── agent-defaults.ts # Ensures Agent settings row + seeds REVIEW/ANALYTICS/SUPPORT skills
    │       ├── modules/
    │       │   ├── qris/             # QRIS module: models (QrisPayment, QrisSettings, QrisPaymentHistory), service, utils, migrations
    │       │   ├── cloud/            # Cloud module: CloudFile, CloudFileProduct, CloudFileProductOption, CloudFileBlockedCustomer, CloudFileHistory
    │       │   ├── hub/              # Hub module: HubProject, HubProjectImage, service, serializer, migration
    │       │   ├── feedback/         # Feedback module: Testimonial, HelpReport, QuickReply, service, serializer, migrations
    │       │   ├── agent/            # Agent module: AgentSetting, AgentSkill, AgentSession, AgentMessage, MonitoringReport + utils (openai/chat/context/monitoring/analytics/serialize)
    │       │   └── snode/            # SNode module: SNodePreset, SNodeServer, service, SNode API client + serializer, migration
    │       ├── scripts/{seed-demo-products.ts,seed-digital-catalog.ts}
    │       ├── search/
    │       │   ├── product.ts        # defineSearchIndex("product", ...)
    │       │   └── helpers/{option-values.ts, pricing.ts, resolve-product-ids.ts}
    │       ├── subscribers/README.md # No subscribers implemented
    │       ├── types/multer.d.ts
    │       └── workflows/
    │           ├── README.md
    │           ├── hooks/{qris-order-created.ts, qris-order-canceled.ts}
    │           ├── hub/hub-project-workflows.ts
    │           ├── feedback/feedback-workflows.ts
    │           ├── agent/agent-workflows.ts
    │           └── qris/{steps,create-qris-payment,update-qris-payment-status,expire-qris-payment,update-qris-settings}.ts
    └── storefront/
        ├── .env.local                # Local env (never commit/expose)
        ├── .prettierrc.json          # { "semi": false }
        ├── AGENTS.md                 # Next.js generated agent rules
        ├── check-env-variables.js    # Requires NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY
        ├── eslint.config.mjs
        ├── next.config.js
        ├── package.json
        ├── postcss.config.js
        ├── tailwind.config.js
        ├── tsconfig.json
        ├── public/favicon.ico
        └── src/
            ├── middleware.ts         # Country-code routing + region cache
            ├── app/
            │   ├── layout.tsx, not-found.tsx, robots.ts, sitemap.ts
            │   ├── opengraph-image.jpg, twitter-image.jpg
            │   ├── llms.txt/route.ts
            │   ├── api/{payment-return,payment-proof/[orderId],cloud-download/[orderId]/[fileId],hub-asset/icon/[handle],hub-asset/image/[handle]/[imageId]}/route.ts
            │   ├── buy/[items]/route.ts
            │   ├── .well-known/ucp/route.ts
            │   ├── ucp/mcp/route.ts
            │   ├── ucp/v1/route.ts
            │   ├── ucp/v1/cart/route.ts
            │   ├── ucp/v1/cart/[cartId]/route.ts
            │   ├── ucp/v1/catalog/{search,lookup}/route.ts
            │   ├── ucp/v1/checkout-sessions/route.ts
            │   ├── ucp/v1/checkout-sessions/[id]/{route.ts,complete/route.ts,cancel/route.ts}
            │   └── [countryCode]/
            │       ├── layout.tsx    # Validates country code against a region
            │       ├── (checkout)/{layout.tsx, not-found.tsx, checkout/page.tsx}
            │       └── (main)/
            │           ├── layout.tsx, page.tsx, not-found.tsx
            │           ├── store/page.tsx
            │           ├── products/[handle]/page.tsx
            │           ├── products/[handle]/markdown/route.ts
            │           ├── categories/[...category]/page.tsx
            │           ├── collections/[handle]/page.tsx
            │           ├── search/page.tsx
            │           ├── cart/{page.tsx, add/route.ts, resume/[cartId]/route.ts}
            │           ├── account/{layout.tsx, @dashboard/..., @login/...}
            │           ├── order/[id]/confirmed/page.tsx
            │           ├── order/[id]/transfer/[token]/{page.tsx,accept/page.tsx,decline/page.tsx}
            │           ├── hub/page.tsx
            │           ├── hub/[handle]/page.tsx
            │           ├── testimoni/page.tsx
            │           ├── verify-account/page.tsx
            │           └── {shipping,returns,terms,privacy,contact}/page.tsx
            ├── lib/
            │   ├── config.ts         # Medusa JS SDK + locale header injection
            │   ├── constants.tsx     # Payment provider ID mapping/helpers
            │   ├── search-client.ts  # InstantSearch adapter -> POST /store/search
            │   ├── hooks/{use-in-view.tsx, use-search-settled.tsx, use-toggle-state.tsx}
            │   ├── context/modal-context.tsx
            │   ├── data/{adyen,cart,categories,collections,cookies,customer,feedback,fulfillment,hub,locale-actions,locales,onboarding,orders,payment,products,qris,regions,store-policies,variants}.ts
            │   ├── ucp/{ucp.ts, operations.ts, mcp.ts}
            │   └── util/{cart-events,compare-addresses,contact,downloads,env,feedback,get-locale-header,get-percentage-diff,get-product-price,hub,inventory,isEmpty,medusa-error,money,payment-error,product,product-markdown,product-option-filters,product-structured-data,qris,repeat,server-cart,site,sort-products,store-policies}.ts
            ├── modules/
            │   ├── account/          # Login/register, profile, addresses, orders, verify, transfer
            │   ├── cart/             # Cart templates/items/summary/preview, empty state
            │   ├── categories/       # Category template
            │   ├── checkout/         # Addresses, shipping, payment (Stripe/Adyen/manual), review, summary
            │   ├── collections/      # Collection template
            │   ├── common/           # UI primitives, icons, inputs, modal, localized link
            │   ├── home/             # Hero, marquee, about, home products, features, service types, benefits, FAQ, testimonials, closing CTA, cards, demo data
            │   ├── hub/              # SWare Hub project card, list template, detail template
            │   ├── layout/           # Nav, footer, side menu, cart button/dropdown, search, selectors
            │   ├── testimonials/     # Testimoni list card + template
            │   ├── order/            # Order confirmation/details, transfer actions
            │   ├── policies/         # PolicyPage, ShippingSummary, PoliciesUnavailable, PlaceholderNotice
            │   ├── products/         # Product template, gallery, actions, options, price, tabs, related
            │   ├── search/           # No-JS search form
            │   ├── shipping/         # Free shipping price nudge
            │   ├── skeletons/        # Loading skeletons
            │   └── store/            # InstantSearch store template, hits, refinements, legacy paginated list
            ├── styles/globals.css
            └── types/{global.ts, icon.ts}
```

---

## 3. Backend Architecture (`apps/backend`)

### 3.1 Medusa configuration
`medusa-config.ts` is minimal:
- Loads env via `loadEnv(process.env.NODE_ENV || "development", process.cwd())`.
- `projectConfig.databaseUrl` from `DATABASE_URL`.
- `projectConfig.http` CORS + secrets from `STORE_CORS`, `ADMIN_CORS`, `AUTH_CORS`, `JWT_SECRET`, `COOKIE_SECRET`.
- Registers custom modules `qris` (`./src/modules/qris`), `cloud` (`./src/modules/cloud`), `hub` (`./src/modules/hub`), `feedback` (`./src/modules/feedback`), `agent` (`./src/modules/agent`), and `snode` (`./src/modules/snode`). No `plugins`, `redisUrl`, event-bus, cache, storage-provider, or payment-provider overrides are configured; default Medusa core modules/providers apply (e.g. `pp_system_default`).
- File storage is local filesystem via `src/lib/storage.ts`: root is `SWARE_STORAGE_DIR` or repo `.sware-storage/` (gitignored), buckets `payment-proofs`, `cloud-files`, `hub-media`; random UUID keys; no binaries in the database. Production needs a persistent volume or object storage.

### 3.2 API routes
File-based Medusa routes under `src/api`:
- `GET /store/custom` — `src/api/store/custom/route.ts`; template placeholder.
- `GET /admin/custom` — `src/api/admin/custom/route.ts`; template placeholder.
- Standard Medusa Store/Admin API routes are supplied by `@medusajs/medusa` and are not re-declared here.
- **QRIS Admin API** (authenticated `/admin/*`):
  - `GET/POST /admin/qris/settings` — read/update payment timeout + default payload (payload validated as QRIS TLV/CRC); POST runs `updateQrisSettingsWorkflow`.
  - `POST /admin/qris/settings/preview` — validate payload, return SVG preview.
  - `GET /admin/qris/orders/:order_id` — QRIS payment + history; auto-expires overdue pending payments.
  - `POST /admin/qris/orders/:order_id/status` — status change via workflow; rejection reason required for REJECTED; optional `admin_note` saved atomically (never cleared when omitted).
  - `POST /admin/qris/orders/:order_id/note` — set or explicitly clear customer-visible `admin_note` for any status.
  - `GET /admin/qris/orders/:order_id/proof` — authenticated proof image stream for the admin "See Proof" modal.
- **QRIS Store API**:
  - `GET /store/qris/config` — safe public config (timeout, manual provider ID, method name).
  - `GET /store/qris/orders/:order_id` — customer-safe payment snapshot + generated `qr_svg` (pending only); optional customer auth with ownership mismatch protection; triggers expiry check.
  - `POST .../cancel` — customer cancel of a pending payment.
  - `POST .../proof` (multipart, max 5 MB, JPG/PNG/WEBP with magic-byte check) / `GET` proof / `DELETE` proof — owner or guest-capability access; only while PENDING and not yet confirmed; storage key never returned.
  - `POST .../confirm` — customer "Already Paid" confirmation; requires proof + PENDING; idempotent via `payment_confirmation_at`.
  - `GET .../downloads` and `GET .../downloads/:file_id` — eligible active Cloud Storage files for a CONFIRMED or COMPLETED order and protected streamed downloads (active non-archived file, purchased eligible product/option, not blocked).
- **Cloud Admin API** (authenticated `/admin/*`):
  - `GET /admin/cloud/files` — non-archived files with product/option/blocked links + latest 100 history rows (no storage keys).
  - `POST /admin/cloud/files` — multipart upload; allowlisted extensions, max 50 MB; auto metadata; upload history.
  - `POST/DELETE /admin/cloud/files/:id` — edit metadata/relations and/or re-upload; soft delete/archive with history; `POST .../:id/status` toggles `is_active`; `GET .../:id/download` streams as admin attachment.
- **SWare Hub Admin API** (authenticated `/admin/*`):
  - `GET /admin/hub/projects` — non-archived projects with icon URL + preview image list.
  - `POST /admin/hub/projects` — multipart create (`icon` single, `images` up to 10, PNG/JPG/JPEG/WEBP); unique slug; icon max 5 MB, preview max 10 MB each.
  - `GET/POST/DELETE /admin/hub/projects/:id` — read, update (replace icon, append images, `remove_image_ids`, `remove_icon`), soft delete (archive).
  - `GET /admin/hub/projects/:id/icon` and `.../images/:imageId` — authenticated media streams.
- **SWare Hub Store API**:
  - `GET /store/hub/projects` — active projects for the storefront list page.
  - `GET /store/hub/projects/:handle` — single active project by slug; 404 otherwise.
  - `GET /store/hub/projects/:handle/icon` and `.../images/:imageId` — public media streams.
- **Testimonial & Help Report Admin API** (authenticated `/admin/*`):
  - `GET /admin/testimonials` — all testimonials newest first (with admin reply fields).
  - `POST /admin/testimonials/:id/reply` — set/clear admin reply, stores admin display name (`first_name last_name` or email) and reply timestamp.
  - `DELETE /admin/testimonials/:id` — admin-only delete.
  - `GET /admin/help-reports` — all Need Help reports newest first (username, message, source, status, date).
  - `POST /admin/help-reports/:id/status` — update status `pending|confirmed|completed` via workflow.
  - `GET /admin/quick-replies?kind=testimonial|order_note` — list Quick Reply templates ordered by `sort_order`; kind optional for all.
  - `POST /admin/quick-replies` — create template (`kind`, `title` 2-80, `content` 2-1000); sort_order appended at end via workflow.
  - `POST /admin/quick-replies/:id` — update template title/content via workflow; `DELETE /admin/quick-replies/:id` deletes it.
  - `POST /admin/quick-replies/reorder` — body `{ kind, ids[] }`; validates all ids belong to kind and persists sequential `sort_order` via workflow.
- **Overview / AI Agent / Automation Admin API** (authenticated `/admin/*`):
  - `GET /admin/overview/analytics` — real DB analytics: revenue from QRIS `CONFIRMED|COMPLETED` payments (weekly 7 days, monthly real days in current month, yearly 2026-2029, all-time), active customers (30d), product availability/stock, orders, pending QRIS/help reports/testimonials, top 3 products, recent orders/reports/testimonials, low stock variants, dominant currency (IDR preferred).
  - `GET /admin/overview/monitoring?limit=` — latest Smart Monitoring reports (severity `critical|warning|info`, title, markdown message, event_type, payload, created_at).
  - `POST /admin/overview/monitoring/scan` — runs stock scan immediately (published managed products vs `low_stock_threshold`), creates deduped reports and returns `{ created, skipped, events }`.
  - `POST /admin/overview/monitoring/test` — force-creates a `monitoring.test` report through AI (or fallback), posts to n8n webhook, returns report + `webhook_sent`/`webhook_error`/`skipped`/`reason`.
  - `GET/POST /admin/agent/sessions` — list sessions (message_count + last_message preview) / create session (`title`).
  - `DELETE /admin/agent/sessions/:id` — deletes session and all its messages via workflow.
  - `GET /admin/agent/sessions/:id/messages` — list session messages in order.
  - `POST /admin/agent/sessions/:id/messages` — send `{ content }`; parses `<NAME>.md` skill tokens, injects custom instructions + admin paths + selected skills markdown + full compact DB snapshot + session history, calls OpenAI-compatible `/chat/completions`, parses/strips `ACTIONS:` JSON into quick actions (with keyword fallback), stores user + assistant messages, returns both.
  - `GET/POST /admin/automation/settings` — read masked settings (`has_api_key`, `api_key_preview`, `has_n8n_webhook_secret`) / update API key (write-only), base URL, model, instructions, monitoring toggles/thresholds, n8n URL/secret, Telegram chat id via workflow.
  - `GET/POST /admin/automation/skills` — list skills ordered / create skill (`name` normalized lowercase 2-40, `title`, `description`, markdown `content` ≤50000, `is_active`).
  - `POST/DELETE /admin/automation/skills/:id` — update skill (unique name check) / delete skill via workflows.
- **SNode Admin API** (authenticated `/admin/*`):
  - `GET /admin/snode/overview` — connection status, presets, SNode servers mapped to admin views (condition, owner, node, egg, allocation, limits, preset, expiry), nodes, users, eggs + defaults.
  - `GET /admin/snode/allocations?node_id=` — allocations for a node with assigned flags.
  - `GET/POST /admin/snode/presets` — list / create Spek Config preset (`name` unique, memory, cpu, disk, swap, io, threads, allocation/backup/database limits).
  - `PATCH/DELETE /admin/snode/presets/:id` — update (unique name) / delete preset.
  - `POST /admin/snode/users` — create a new SNode user (`email`, `username`, `password` min 8, `timezone` IANA, `language` locale) via the SNode Application API; returns the created `{ id, username, email }`.
  - `PATCH /admin/snode/users/:id` — update an SNode user (`email`, `username` required; optional new `password` min 8, `timezone`, `language`). Timezone is only sent when provided because the SNode Application API does not expose it on reads.
  - `POST /admin/snode/servers` — create SNode server: `mode=quick` (preset + owner + expiry; auto-picks free allocation/node and default Node.js egg) or `mode=manual` (node, primary + additional allocations, egg, docker image, startup, environment, limits, feature limits); stores local metadata + expiry in `snode_server`.
  - `POST /admin/snode/servers/:id/action` — `suspend|unsuspend|reinstall|delete` against SNode Application API; delete also removes local metadata. Job `src/jobs/snode-expire-servers.ts` auto-suspends expired servers every 15 minutes.
- **Testimonial & Help Report Store API**:
  - `GET /store/testimonials` — public list of all testimonials with admin reply.
  - `GET /store/testimonials/preview?limit=6` — public home preview; omits admin reply fields.
  - `GET /store/testimonials/order/:order_id` — testimonial for an order (optional customer auth with ownership check).
  - `POST /store/testimonials` — customer auth required; only when QRIS payment status is `COMPLETED`; owner-checked; one testimonial per order (unique `order_id`); name 2-80, rating integer 1-5, message 3-1000.
  - `POST /store/help-reports` — optional customer auth; message 3-1000, optional `order_id` (owner-checked when auth), `source` allowlist; guest name defaults to `Guest`; linked to customer id/name when authenticated.
  - `GET /store/help-reports?order_id=` — optional customer auth; returns only the authenticated customer's own reports (status visible in order detail); guests get an empty list.
- `src/api/middlewares.ts` applies search middleware, QRIS/cloud validators, optional customer auth, multer memory upload middleware (single file for proof/cloud, multi-field `icon`+`images` for SWare Hub), required customer auth for `POST /store/testimonials`, and optional customer auth for order testimonial lookup and help-report routes.

### 3.3 Search index (custom)
`src/search/product.ts` defines a Medusa search index named `product` (entity `product`, primary key `id`) using `defineSearchIndex`, `graphConsume`, `graphSeed`, and `search`.
- Fields: `id`, hidden filterable `status` and `sales_channel_ids` (not retrievable), weighted searchable `title`/`description`/`option_values`, retrievable `handle`/`thumbnail`, sortable `created_at`, facetable `category`/`labels`/`option_values`, plus per-currency price fields.
- Price currencies hardcoded to `["eur", "usd"]` (`PRICE_CURRENCIES`) — must stay in sync with storefront `SEARCH_PRICE_CURRENCIES` in `src/lib/search-client.ts`.
- Price fields: `min_price_*`, `max_price_*`, `original_price_*`, `on_sale_*`; min/max declared stats facets. `on_sale` is true when cheapest variant's original > calculated.
- `option_values` are flattened as `"<Option title>:<value>"` (`helpers/option-values.ts`).
- `PRODUCT_EVENTS`: product, product-variant, product-option, product-option-value, product-tag, product-category, sales-channel events. Only `product.deleted` deletes a document; related events resolve product IDs to re-read.
- `helpers/resolve-product-ids.ts` maps related entity events back to product IDs via `query.graph` (with `withDeleted` for deleted rows); sales-channel deletion queries the index itself.
- Source TODOs: price-list changes/dates and some link/batch-price workflows emit no events, so those may not reindex automatically.
- Settings: `typo_tolerance` enabled.

### 3.4 Custom modules, links, workflows, subscribers, jobs, admin UI
- **QRIS module** (`src/modules/qris/`): `QrisPayment` (statuses `PENDING|CONFIRMED|COMPLETED|CANCELED|EXPIRED|REJECTED`, `completed_at`), `QrisSettings`, `QrisPaymentHistory` models + service/workflows (`create-qris-payment`, `update-qris-payment-status`, `expire-qris-payment`, `update-qris-settings`), order-created/canceled hooks, every-minute expiry job `src/jobs/expire-qris-payments.ts`, QRIS TLV/CRC validation and SVG generation utilities. Transition `CONFIRMED -> COMPLETED` is allowed; `COMPLETED` is terminal.
- **Cloud module** (`src/modules/cloud/`): `CloudFile`, `CloudFileProduct`, `CloudFileProductOption`, `CloudFileBlockedCustomer`, `CloudFileHistory`; service with relation handling, option-level eligibility filter and history snapshots; workflows in `src/workflows/cloud/cloud-file-workflows.ts`; admin download/proof/digital-download streaming.
- **Hub module** (`src/modules/hub/`): `HubProject` and `HubProjectImage`; service for project/image CRUD + archive/restore; workflows `createHubProjectWorkflow`, `updateHubProjectWorkflow`, `deleteHubProjectWorkflow`; serializer; migration `Migration20261225073533.ts`. Icon + preview images are validated in `src/lib/file-validation.ts` (`validateHubImage`, PNG/JPG/JPEG/WEBP, icon max 5 MB, preview max 10 MB) and stored in `.sware-storage/hub-media`.
- **Feedback module** (`src/modules/feedback/`): `Testimonial` (order_id unique, customer_id, customer_name, rating, message, admin_reply, admin_reply_by, admin_reply_at), `HelpReport` (customer_id, order_id, customer_name, message, source, status enum `pending|confirmed|completed`), and `QuickReply` (kind `testimonial|order_note`, title, content, sort_order); service helpers (`getTestimonialByOrder`, newest lists, customer report filter, `listQuickRepliesByKind`); workflows `createTestimonialWorkflow`, `replyTestimonialWorkflow`, `deleteTestimonialWorkflow`, `createHelpReportWorkflow`, `updateHelpReportStatusWorkflow`, `createQuickReplyWorkflow`, `updateQuickReplyWorkflow`, `deleteQuickReplyWorkflow`, `reorderQuickRepliesWorkflow` with compensations; serializer; migrations `Migration20261225223400.ts` and `Migration20261226011448.ts` (quick_reply table).
- **SNode module** (`src/modules/snode/`): `SNodePreset` (Spek Config specs) and `SNodeServer` (local metadata: snode_server_id, owner, node, preset, expires_at, expiry_days, expired_suspended_at, created_by); migration `Migration20261227225313.ts`; `utils/snode-api.ts` (SNode Application API client for nodes, allocations, users, eggs with variables, servers, suspend/unsuspend/reinstall/delete-force), `utils/serialize.ts` (condition mapping + preset matching), admin UI `/app/snode` (SNode Server) and `/app/spek-config` (Spek Config); env `SNODE_API_URL`, `SNODE_API_KEY`, `SNODE_PANEL_URL`, `SNODE_DEFAULT_EGG_NAME`.
- **Agent module** (`src/modules/agent/`): `AgentSetting` (single settings row, masked API key/n8n secret, monitoring toggles/thresholds), `AgentSkill` (name unique, title, description, markdown content, sort_order, is_active), `AgentSession`, `AgentMessage` (role user/assistant, content, skills JSON, actions JSON), `MonitoringReport` (event_type, severity, title, message, payload, source); migration `Migration20261226033317.ts`; workflows `updateAgentSettingsWorkflow`, `createAgentSkillWorkflow`, `updateAgentSkillWorkflow`, `deleteAgentSkillWorkflow`, `createAgentSessionWorkflow`, `deleteAgentSessionWorkflow`, `createAgentMessageWorkflow`, `createMonitoringReportWorkflow`; utils: `openai.ts` (OpenAI-compatible fetch with timeout/config errors + shared `getAgentEndpoint`), `context.ts` (compact DB snapshot from query graph + feedback/qris/cloud/hub services), `chat.ts` (skill token parsing, system prompt with admin paths, ACTIONS parsing/fallback, session-scoped history), `overview-analytics.ts` (pure analytics builder with WIB date buckets), `monitoring.ts` (emoji stripping, AI/fallback Telegram Markdown message, n8n webhook POST, low-rating/help hooks, stock scan with 6h dedupe), `telegram-sync.ts` (full dashboard snapshot for the Telegram agent: settings, AI endpoint/model, admin paths, skills, product summary ON/OFF + top 3, compact dashboard JSON; POSTs to the n8n sync webhook), `serialize.ts`, `admin-paths.ts`.
- **Telegram Admin Agent (n8n):** `POST /admin/agent/telegram/sync` and job `src/jobs/telegram-snapshot-sync.ts` (every 5 minutes) push the dashboard snapshot to the unified n8n webhook `/webhook/sware` (derived from `n8n_webhook_url`, override with `SWARE_N8N_SYNC_URL`) using `X-SWare-Secret`. Smart Monitoring events post to the same `/webhook/sware` endpoint with `source: "monitoring"`; sync payloads carry `source: "sync"`; the Telegram bot webhook also points to `/webhook/sware` and is identified by the `X-Telegram-Bot-Api-Secret-Token` header. A single n8n `Classify Request` Code node routes each request to the Telegram, Monitoring, or Sync lane, and requests with an invalid secret fall into `Ignore Unauthorized`. The workflow stores the snapshot in workflow static data and serves an admin-only Telegram bot: `/ask <pertanyaan>` (free-text dashboard Q&A via the same AI key/base URL/model as Overview), `/plan [fokus]` (forward-looking plan report), `/product` (total products, ON/OFF list, top 3 best sellers), `/help`. Plain text is treated as `/ask`. Only `telegram_chat_id` (fallback `6967537825`) is authorized. The agent is read-only: it answers from the snapshot and never mutates data.
- **Smart Monitoring event flow:** hooks in `POST /store/testimonials` (rating ≤ `low_rating_max`, severity critical for ≤2 else warning) and `POST /store/help-reports` (warning), plus `src/jobs/stock-monitoring.ts` every 15 minutes and manual scan; events honor monitoring master/event toggles, create `MonitoringReport`, then POST payload (`event`, `severity`, `title`, `message`, `telegram_text`, `parse_mode`, `chat_id`, `action_path`, `action_label`, `action_url`, `data`, `created_at`, optional `X-SWare-Secret`) to configured n8n webhook. Each event carries an admin action (`/app/overview`, `/app/products/:id`, `/app/testimoni`, `/app/reports`); Smart Monitoring cards render the same action button, and n8n turns `action_url` into a Telegram inline keyboard URL button. `action_url` base comes from `SWARE_ADMIN_URL` (fallback `ADMIN_URL`, default local `http://lvh.me:9000` which resolves to localhost and is accepted by Telegram; set `SWARE_ADMIN_URL` to the public admin URL in production). Importable workflow: `integrations/n8n/sware-smart-monitoring-workflow.json` (+ README); Webhook must be POST and connected to Telegram Send Message. Stock scan clamps negative per-variant availability to 0 before summing.
- **Module links:** none (`src/links/` only README); custom modules use plain `*_id` columns instead of links.
- **Subscribers:** none (`src/subscribers/` only README).
- **Admin extensions:**
  - `/app/settings/qris` — QRIS timeout + raw payload settings with SVG preview.
  - `/app/cloud-storage` — Cloud Storage file table, upload/edit modal, eligible product/option wizard, blocked users selector, activity history with mobile list + detail modal.
  - `/app/hub` — SWare Hub project table + create/edit modal with drag & drop icon upload (PNG/JPG/WEBP) and multi image preview upload.
  - `/app/testimoni` — Testimoni table (name, rating, message, date, admin reply) with reply modal and delete confirmation; reply modal includes the shared `QuickReplyPicker` (`kind="testimonial"`) with template insert, per-template edit/delete, and Settings modal; replies stored with admin name/date.
  - `/app/reports` — Report table (Username, message, source, date, status badge) with status selector (`Pending`/`Confirmed`/`Completed`).
  - `/app/overview` — Overview dashboard: KPI cards, green curved SVG revenue chart (weekly 7 days / monthly real days / yearly 2026-2029), top 3 products, low stock list, recent orders/help reports/testimonials, right column with 4:5 AI Agent chat (sessions add/delete, bubbles, slash skills quick-action + Enter/click insert, removable skill chips + Batalkan skill, markdown + code blocks, quick action buttons, Enter never sends, Send button only) above Smart Monitoring report list (no input, severity styled, polls every 30s + update event).
  - `/app/snode` — SNode Server: connection badge + refresh, server list (condition/suspended/preset badges, owner/node/allocation/specs/expiry, icon-only suspend/unsuspend/reinstall/delete), quick create (name, owner, clickable Spek Config presets, expiry 7/14/30/60/90), manual create (identity, node + primary/additional allocations, egg + docker image + startup + environment variables, optional preset/custom specs, feature limits, expiry). Both owner selectors include icon-only Create User and Edit User buttons that open a focused modal form (email, username, password with 8-character generator; create shows timezone/language, edit leaves password blank to keep it and only sends timezone when changed) and auto-select the created user.
  - `/app/spek-config` — Spek Config preset CRUD: list + create/edit form (name, description, memory, CPU, disk, swap, IO, threads, allocation/backup/database limits) + delete.
  - `/app/automation` — Automation settings: Chat Agent API key (masked/clear), base URL (default `https://9router.nelsencreative.com/v1`), model, custom instructions; Smart Monitoring master/event toggles, stock threshold, low-rating max, n8n webhook URL/secret, Telegram chat id, Test Monitoring/Scan Stok buttons; Skills list with add/edit/delete and large markdown editor split preview modal (`components/agent/skill-editor-modal.tsx`).
  - Shared Quick Replies UI (`components/quick-replies/`): `quick-reply-picker.tsx` (Quick Replies list, insert-on-click, per-item edit/delete buttons, Settings button; also used in the order QRIS widget note section with `kind="order_note"`) and `quick-reply-settings-modal.tsx` (create form, drag-handle ordering persisted via reorder API, inline edit/delete for each template).
  - Shared Agent UI (`components/agent/`): `agent-chat.tsx`, `smart-monitoring.tsx` (dedupes unchanged poll results, pauses polling when tab hidden), `markdown-viewer.tsx` (markdown + isolated code blocks with copy; per-call regex state + recursion depth guard to prevent infinite inline parsing), `revenue-line-chart.tsx`, `skill-editor-modal.tsx`.
  - Order widgets: `order-qris-widget.tsx` (status incl. Completed, customer-visible note with Quick Replies picker, proof modal), `order-customer-contact-widget.tsx`.
- **Authentication:** default Medusa auth (emailpass) for admin/customer; custom admin routes inherit `/admin/*` auth; store QRIS routes use optional customer auth (`allowUnauthenticated`) for ownership checks and guest order-ID capability.
- **Integrations:** no Stripe/Adyen configuration in `medusa-config.ts`; manual QRIS uses the Medusa system payment provider.

### 3.5 Data seeding and migration scripts
- `src/migration-scripts/initial-data-seed.ts` runs during `medusa db:migrate`. Seeds:
  - Default sales channel and default publishable API key (linked).
  - Default store with EUR (default) and USD currencies.
  - Europe region (EUR) for `gb, de, dk, se, fr, es, it`, payment provider `pp_system_default`, region metadata from `DEFAULT_REGION_STORE_POLICIES`.
  - Tax regions for those countries.
  - European Warehouse stock location, fulfillment set/service zone, manual fulfillment provider links, Standard and Express shipping options (flat 10 in region/USD/EUR).
  - Categories Shirts/Sweatshirts/Pants/Merch, shared Size and Color options, four demo products (T-Shirt, Sweatshirt, Sweatpants, Shorts) with variants/prices/images, inventory levels.
- `src/migration-scripts/region-store-policies.ts` fills missing store-policy metadata keys on every existing region using `DEFAULT_REGION_STORE_POLICIES`.
- `src/lib/region-store-policies.ts` defines defaults: `return_window_days: 30`, `free_returns: false`, `shipping_rate: 10`, `handling_days_min: 0`, `handling_days_max: 1`, `transit_days_min: 2`, `transit_days_max: 3`.
- `src/scripts/seed-demo-products.ts` is an optional `medusa exec` script creating 50 deterministic demo products (handles `demo-{n}-{type}`), extra collections/tags/options, variants capped at 12, using existing sales channel/shipping profile/categories, then reingesting search documents. Re-runs skip existing handles. Nothing in the app depends on it.
- `src/scripts/seed-digital-catalog.ts` is an idempotent `medusa exec` script that unpublishes the physical demo products, creates 3 categories (Panel Pterodactyl, Script Bot WhatsApp, API & Credit) and 4 digital products with 30 variants and IDR prices, without shipping profiles.
- `src/migration-scripts/indonesia-idr.ts` ensures the IDR currency, the Indonesia region (`id`), tax region, and IDR prices exist (idempotent).
- `src/migration-scripts/qris-settings.ts` ensures QRIS settings exist.
- `src/migration-scripts/hub-projects.ts` seeds the 8 SWare Hub projects (SKey, SLand, SNode, SGent, SBot, SLyst, SWallet, SDeck) with titles, taglines, descriptions, status, platform, release label, link name, and feature lists; existing slugs are skipped.
- `src/migration-scripts/agent-defaults.ts` ensures the single Agent settings row (default base URL `https://9router.nelsencreative.com/v1`, model `nelsen-ai`, instructions, monitoring defaults) and seeds trial skills `REVIEW.md` (review), `ANALYTICS.md` (analytics), `SUPPORT.md` (support) when missing.
- `instrumentation.ts` is entirely commented out; no OpenTelemetry active.
- Tests: `jest.config.js` and `integration-tests/setup.js` exist, but no `*.spec.ts` test files were found in the repository.

---

## 4. Storefront Architecture (`apps/storefront`)

### 4.1 Framework and rendering
- Next.js `16.5.1` App Router, React `19.3.1`, TypeScript ^6.0.3, `strict: true` in tsconfig.
- `next.config.js`: `reactStrictMode`, `typescript.ignoreBuildErrors: true` (build does not fail on TS errors), `images.unoptimized: true`, remote image patterns for localhost, S3 wildcard, and optional Medusa Cloud S3 host/path. Rewrites: `/:countryCode/products/:handle.md` and `Accept: text/markdown` -> markdown route. Headers: `Link: </.well-known/ucp>; rel="ucp"` on all paths; `Vary: Accept` on product paths. Fetch logging full URL.
- `check-env-variables.js` exits the process if `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` is missing.
- Server Components and Server Actions fetch directly from Medusa; Client Components handle interactivity (InstantSearch, checkout payment widgets, forms).

### 4.2 Entry points and middleware
- `src/app/layout.tsx`: root HTML (`lang="en"`, `data-mode="light"`), imports `styles/globals.css`, adds UCP `<link>`; no theme provider.
- `src/middleware.ts`:
  - Skips paths with file extensions and matcher excludes `api/`, `ucp/`, `buy/`, `.well-known/`, Next static/image, favicon, images/assets, image extensions.
  - Fetches `/store/regions` (with publishable key) into an in-memory 1-hour region map (falls back to stale cache on backend outage).
  - Resolves URL country code against region countries; otherwise `NEXT_PUBLIC_DEFAULT_REGION` (default `dk`), else first region.
  - Rewrites `/` to `/{defaultCountry}`; redirects paths missing a valid country prefix to `/{country}/...` (307). Sets `_medusa_cache_id` cookie (1 day) used for Next cache tags.
- `src/app/[countryCode]/layout.tsx` validates country via `getRegion`, else `notFound()`.

### 4.3 Route organization
- `(main)` layout: `Nav`, optional `CartMismatchBanner`, optional `FreeShippingPriceNudge` popup, children, `Footer`.
- `(checkout)` layout: separate minimal header (back to cart, store link), children, Medusa CTA.
- Pages:
  - Home `/[countryCode]`: `force-static`, `revalidate = 60`, Hero + featured product rails per collection, Organization/WebSite JSON-LD, hreflang alternates.
  - `/[countryCode]/store`: client `InstantSearch` product listing (`PRODUCT_LIMIT = 12`) with refinements, price slider, option facets, on-sale toggle, category/labels facets, search box, pagination.
  - `/[countryCode]/products/[handle]`: `force-static`, `revalidate = 60`; product info, variant image gallery, product tabs, product actions, related products, OpenGraph product meta and JSON-LD.
  - `/[countryCode]/categories/[...category]` and `/collections/[handle]`: server-rendered listings using `PaginatedProducts` (`listProductsWithSort`, 100 products fetched then sorted/sliced, option value filters).
  - `/[countryCode]/search`: server search via `/store/products?q=` (limit 24), no-JS form, `robots: noindex`.
  - `/[countryCode]/cart`: cart template; `POST /[countryCode]/cart/add`: no-JS add-to-cart form handler (resolves variant from product options, creates/reuses cart, 303 to cart); `GET /[countryCode]/cart/resume/[cartId]`: activates a UCP cart and redirects to checkout.
  - `/[countryCode]/checkout`: address, shipping, payment, review steps (step in `?step=` query), checkout summary, `PaymentWrapper`.
  - Account: parallel routes `@dashboard` (overview, profile, addresses, orders, order details) and `@login` (login/register); layout shows dashboard if customer else login.
  - `/[countryCode]/hub`: SWare Hub project list (server fetch of `/store/hub/projects`) rendered with the store product grid; `/[countryCode]/hub/[handle]`: project detail with 1:1 icon panel, metadata (platform, release, status, link), description, feature list, horizontally scrollable preview images (fixed max height, width auto) and a `Go to {link name}` button.
  - `/[countryCode]/testimoni`: public list of all testimonials (one card per row on mobile/desktop) with name, rating, message, date and nested admin reply card (admin name, reply, date); no profile photos/avatars; empty state when none.
  - Orders: confirmation `/[countryCode]/order/[id]/confirmed`; transfer pages under `/[countryCode]/order/[id]/transfer/[token]` (accept/decline).
  - `/[countryCode]/verify-account`: email verification landing.
  - Policy/content pages: `/shipping`, `/returns` derive values from region metadata; `/terms`, `/privacy`, `/contact` are placeholder notice + static copy.
- Non-localized API routes: `/api/payment-return`, `/api/payment-proof/[orderId]`, `/api/cloud-download/[orderId]/[fileId]`, `/api/hub-asset/icon/[handle]`, `/api/hub-asset/image/[handle]/[imageId]`, `/buy/[items]`, `/llms.txt`, `/sitemap.xml`, `/robots.txt`, `/.well-known/ucp`, `/ucp/mcp`, `/ucp/v1/*`.

### 4.4 Layout, reusable components, styling
- Feature modules under `src/modules/<feature>`: `account`, `cart`, `categories`, `checkout`, `collections`, `common`, `home`, `hub`, `layout`, `order`, `policies`, `products`, `search`, `shipping`, `skeletons`, `store`, `testimonials`.
- Common UI primitives in `src/modules/common/components/ui/index.tsx` (`Text`, `Heading`, `Button`, `Container`, `Badge`, `IconBadge`, `IconButton`, `Label`, `Input`, `Table`, `RadioGroup`, `Checkbox`, `clx`) — local replacements for some `@medusajs/ui` usages. Icons under `src/modules/common/icons`.
- Styling: Tailwind CSS `^3.0.23` via `postcss.config.js`; `tailwind.config.js` uses `@medusajs/ui-preset`, custom grey scale, radii, breakpoints (`2xsmall 320`, `xsmall 512`, `small 1024`, `medium 1280`, `large 1440`, `xlarge 1680`, `2xlarge 1920`), Inter font stack, animations. `tailwindcss-radix` plugin. `globals.css`: Tailwind layers, `content-container` (`max-w-[1440px] px-6`), `.contrast-btn`, typography classes (`text-small-regular`, `text-2xl-semi`, etc.), scrollbar/autofill utilities.
- Design system: SWare Brutalist-Tech / Editorial Commerce theme implemented from `RE-DESIGN.md` — orange `#FF5A02` accent, near-black `#0C0C0C`, light/dark semantic CSS variables in `globals.css`, square corners for cards/buttons/inputs (Tailwind radius overrides, badges may use `rounded-full`), divider-based grids (`.product-grid`), square 1:1 product media (`Thumbnail`). Medusa `ui-*` preset variables are remapped to the SWare palette so both APIs resolve to one token set.
- **Theme/dark mode:** three-mode switcher (`system`/`light`/`dark`) in `modules/common/components/theme-provider` + `theme-switcher`; `system` default, persisted in `localStorage` under `sware-theme`, inline pre-paint script in `app/layout.tsx` prevents theme flash, OS preference changes followed, `.dark` class + `data-mode` applied on `<html>`. Switcher lives in header (desktop) and mobile menu drawer.

### 4.5 State management
- No global state library. Server Components + Server Actions for server data; local React `useState`/context for UI.
- Cookies: `_medusa_jwt` (auth), `_medusa_cart_id`, `_medusa_cache_id`, `_medusa_locale`, `_medusa_pending_customer`, `_medusa_onboarding`.
- `useToggleState`, `useIntersection`/`useInView`, `useSearchSettled` hooks; `ModalContext` exists (not central to current pages).
- InstantSearch client state for `/store` listing and nav search drawer.
- Cart update event helper `lib/util/cart-events.ts` (custom browser event) refreshes cart UI.

### 4.6 API communication with Medusa
- `src/lib/config.ts` creates `sdk` from `@medusajs/js-sdk` with `baseUrl` = `NEXT_PUBLIC_MEDUSA_BACKEND_URL` (default `http://localhost:9000`), `publishableKey` = `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY`, `debug` in development. Overrides `sdk.client.fetch` to inject `x-medusa-locale` from the locale cookie.
- `src/lib/data/*` wraps SDK calls (`"use server"` where server actions). Reads use `cache: "force-cache"` with Next tags from `getCacheOptions(tag)` => `tag-${_medusa_cache_id}`; mutations revalidate cart/fulfillment/customer/order tags.
- `getAuthHeaders()` builds `Authorization: Bearer <_medusa_jwt>` from cookie.
- Middleware fetches `/store/regions` directly with `x-publishable-api-key` (Edge-compatible).
- Storefront search client `src/lib/search-client.ts`: `createInstantSearchAdapter` to `POST /store/search` via sdk, index `product`, `match_strategy: "last"`, numeric attributes min/max price per indexed currency.

### 4.7 Catalog, product, cart, checkout, account
- **Catalog:** `/store` uses search index; categories/collections/search page use Store API product list. Category/collection pages support `sortBy`, `page`, `optionValueIds`. Product cards use `ProductPreview`, `Thumbnail`, price formatting via money utils, and a description snippet (`getProductDescriptionSnippet`, max 100 chars ending `...`) between title and price.
- **Product detail:** variant selection by option IDs, preselected in-stock variant or first variant, `?v_id=` URL sync, stock via `isVariantInStock`, no-JS form posts to `/[countryCode]/cart/add`, JS adds via `addToCart` server action. Related products, variant image gallery, product tabs, JSON-LD/OG metadata.
- **Cart:** cookie-backed cart ID; server actions `getOrSetCart`, `addToCart`, `updateLineItem`, `deleteLineItem`, `setShippingMethod`, `applyPromotions`, `initiatePaymentSession`, `setAddresses`, `placeOrder`, `updateRegion`; cart dropdown and mismatch banner. Gift card/discount removal helpers are commented out/empty stubs.
- **Checkout:** multi-step form (`step=address|delivery|payment|review`), shipping options from `/store/shipping-options`, payment providers from `/store/payment-providers`, `PaymentWrapper` for Stripe/Medusa Payments, `PaymentButton` dispatches Stripe-like / Adyen / manual (`pp_system_default`) / default disabled.
  - Stripe-like: `NEXT_PUBLIC_STRIPE_KEY` or `NEXT_PUBLIC_MEDUSA_PAYMENTS_PUBLISHABLE_KEY`; Stripe Payment Element; `confirmPayment` with `redirect: "if_required"`, return URL `/api/payment-return`.
  - Adyen: `@adyen/adyen-web` Drop-in (Card, Apple Pay, Google Pay) using `NEXT_PUBLIC_ADYEN_CLIENT_KEY`/`NEXT_PUBLIC_ADYEN_ENVIRONMENT`; `submitAdyenPayment` server action updates payment session and completes cart; return URL `/api/payment-return?redirectResult=...`.
  - Manual: test payment button (dev helper) calls `placeOrder`.
  - `/api/payment-return` handles Stripe PaymentIntent return and Adyen redirect return; validates session data, sets cart cookie, places order or redirects back with errors.
- **Account:** register/login via `sdk.auth.register`/`login` (customer + emailpass); email verification flow stores pending customer in cookie and creates customer on login; JWT httpOnly cookie (`sameSite: lax`); profile update (including phone/WhatsApp), addresses CRUD, order list/details, order transfer request/accept/decline, sign out. The account layout footer links to `/customer-service`, but no such route exists.
- **Manual QRIS payment:** checkout payment review shows the manual QRIS method; order confirmation/details render `QrisPaymentPanel` with generated QR SVG, countdown, customer note, admin note, cancel action, payment proof upload/preview/delete, and an "Already Paid" confirmation. Proof/proxy routes are `/api/payment-proof/[orderId]`; confirmed and completed orders show `DigitalDownloads` (eligible Cloud Storage files) via `/api/cloud-download/[orderId]/[fileId]`.
- **Testimoni & Need Help:** order detail renders `TestimonialSection` when the QRIS payment status is `COMPLETED`: name input, rating button-dropdown (1-5), testimonial textarea, submit, and read-only submitted testimonial with admin reply (no customer edit/delete). A reusable `NeedHelp` toggle (one textarea + submit) appears under the testimonial textarea, on the order detail for all statuses, in the footer, on the home closing CTA, and on product pages; its reports are stored via `/store/help-reports` and customer reports with statuses (`Pending`/`Confirmed`/`Completed`) are listed on the order detail. `/testimoni` lists all testimonials publicly. Home fetches `/store/testimonials/preview` (limit 8) and shows up to 6 preview cards without admin replies (falls back to existing demo section when no real testimonials exist). Storefront server actions live in `lib/data/feedback.ts`; types/formatters in `lib/util/feedback.ts`.
- **SWare Hub:** topbar (desktop) and mobile side menu include `SWare Hub` and `Orders` entries; `/hub` lists projects in `product-grid` cards whose 1:1 media uses the `.sware-hatch` diagonal pattern with the app icon at ~44% of the area; `/hub/[handle]` renders the detail page, preview images through `/api/hub-asset/*` proxies.
- **Locale:** cookie-based locale (`_medusa_locale`), language selector in side menu fetching `/store/locales` (returns null on failure/404); locale sent on cart creation and SDK requests. Backend has no localization module/plugin configured in `medusa-config.ts`; depending on Medusa version the endpoint may be unavailable, handled gracefully.
- **Store policies:** pages read region metadata keys (written by migration scripts). `getRegionPolicies` returns null if any required value is missing/invalid, so pages show `PoliciesUnavailable` instead of guesses. `store-policies` util builds schema.org shipping/return policy objects used in product JSON-LD.
- **Agent-facing features:**
  - `/llms.txt`: generated Markdown store map (countries, currencies, categories, collections, buying instructions, policies).
  - Product `.md` / `Accept: text/markdown`: `lib/util/product-markdown.ts`, route `/[countryCode]/products/[handle]/markdown`.
  - `/buy/{variant_id}:{quantity},...`: UCP cart permalink; validates items, creates cart, activates cart cookie, 303 to checkout.
  - UCP profile at `/.well-known/ucp`; REST at `/ucp/v1/*` and MCP JSON-RPC at `/ucp/mcp`; implementation in `lib/ucp/{ucp,operations,mcp}.ts`. Supports catalog search/lookup, cart CRUD/cancel, checkout-sessions create/get/update/complete/cancel. Payment is not taken via API: open sessions return `requires_escalation` with `continue_url` (storefront checkout). Idempotency cache is in-process memory (10 min, max 500 entries).
  - Sitemap lists static paths, products, categories, collections per country; robots disallows cart/checkout/account/order/buy.
- **Responsive behavior:** Tailwind breakpoints; nav switches to side menu; checkout grid `small:grid-cols-[1fr_416px]`; product layout stacks below `small`; mobile product actions bar; search drawer full-height right panel; standard starter responsive patterns.
- **SEO:** metadata/alternates/hreflang on home/product; JSON-LD Organization/WebSite/Product; OpenGraph/Twitter images in `src/app`; canonical URLs via `getSiteOrigin` (`NEXT_PUBLIC_BASE_URL` or request headers).

### 4.8 SWare redesign implementation (visual layer)
- **Tokens:** `src/styles/globals.css` defines `:root`/`.dark` SWare variables (`--brand #FF5A02`, background/foreground/surface/border/muted/subtle) and overrides Medusa preset variables (`--bg-*`, `--fg-*`, `--border-*`) so `ui-*` classes follow the theme. `tailwind.config.js` adds `brand`/`sware.*` utilities, a Georgia serif stack for editorial italic accents, square radius overrides (cards/buttons/inputs `0px`; `rounded-full` kept for badges), and `.product-grid` divider grid in `globals.css`. Global page scrollbar visuals hidden while scrolling remains; `prefers-reduced-motion` honored.
- **Theme:** `ThemeProvider` + pre-paint script (`sware-theme` localStorage key); `ThemeSwitcher` segmented control with System/Light/Dark.
- **Shell:** `Ticker` (always orange `#FF5A02` with white text/slashes, factual store labels only), rebuilt `Nav` (SWare brand + desktop links in a single `.sware-hatch` diagonal-pattern column, `StoreLogo` theme-aware assets from `/logo-black.png` + `/logo-white.png` with fallback, right search/theme/account/cart groups separated by borders with responsive min widths), `SideMenu` mobile Dialog drawer (nav links, active state, theme switcher, locale/country selectors), `Footer` data-driven columns (shop/categories/collections/support) without starter Medusa links, checkout header rebranded SWare. `.sware-hatch` uses `repeating-linear-gradient` 45° with theme-aware `--hatch-bg`/`--hatch-line` variables; logo assets were not present in `public/` at implementation time, component hides each missing asset on error until supplied.
- **Home:** editorial `Hero` (mixed sans + serif italic, real category index), `CategoryGrid` from live categories, collection rails using shared `ProductCard`, factual service link strip.
- **Catalog/PDP:** `ProductCard` shared presentational card; `Thumbnail` always square 1:1 (`aspect-square`, `object-cover`); `/store` InstantSearch layout with desktop sidebar and mobile filter drawer (single widget tree, existing InstantSearch connectors preserved); result count via `useStats`; category/collection pages use border grid + sidebar; PDP two-column layout with `Breadcrumbs`, square gallery, price/options/actions and related products share card/grid; shipping tab links to real policy pages instead of hardcoded claims.
- **Cart/checkout/account/order:** restyled with tokens, square controls, bordered summary columns, active-border account nav; all server actions, checkout step params, payment wrappers, variant selection/no-JS add-to-cart form, cart cookies, account parallel routes, and UCP/SEO/agent routes left functionally unchanged.
- **Branding:** `STORE_NAME` is `SWare`; starter copy/links (`Medusa Store`, `/content/*` policy links) replaced with real routes (`/privacy`, `/terms`). `MedusaCTA` component remains in the repo but is no longer rendered.

---

## 5. Important Files and Responsibilities

### Backend
| File | Responsibility |
|---|---|
| `apps/backend/medusa-config.ts` | Database URL, HTTP CORS/secrets; registers `qris`, `cloud`, `hub` modules |
| `apps/backend/package.json` | Medusa scripts (`build`, `start`, `dev`, `lint`, three test modes) and deps |
| `apps/backend/src/api/middlewares.ts` | Store search middleware, QRIS/cloud validators, optional customer auth, multer upload middleware |
| `apps/backend/src/search/product.ts` | Product search index schema, events, seed/consume hooks |
| `apps/backend/src/search/helpers/*.ts` | Option value flattening, pricing fields/load, event->product ID resolution |
| `apps/backend/src/lib/storage.ts` | Local persistent storage root/buckets, safe key resolution, read/save/delete |
| `apps/backend/src/lib/file-validation.ts` | Size/extension/MIME/magic-byte validation for proofs, cloud files, Hub media |
| `apps/backend/src/lib/region-store-policies.ts` | Store-policy metadata defaults/types |
| `apps/backend/src/modules/qris/**` | QRIS models, service, workflows, migrations, payload/SVG utilities |
| `apps/backend/src/modules/cloud/**` | Cloud Storage models/service/serializer/migrations + eligibility rules |
| `apps/backend/src/modules/hub/**` | SWare Hub project/image models, service, serializer, migration |
| `apps/backend/src/modules/feedback/**` | Testimonial + HelpReport + QuickReply models, service, serializer, migrations |
| `apps/backend/src/modules/agent/**` | Agent settings/skills/sessions/messages/monitoring models, service, analytics/openai/chat/context/monitoring utils, migration |
| `apps/backend/src/modules/snode/**` | SNode preset/server models, service, Application API client, serializer, migration |
| `apps/backend/src/jobs/snode-expire-servers.ts` | Every-15-minute SNode expiry auto-suspend job |
| `apps/backend/src/api/admin/snode/**` | SNode overview, allocations, preset CRUD, server create/actions admin routes |
| `apps/backend/src/admin/lib/snode-api.ts` | SNode admin types + fetch helpers |
| `apps/backend/src/admin/components/snode/user-form-modal.tsx` | SNode user create/edit modal (email, username, password generator, timezone, language) |
| `apps/backend/src/admin/routes/{snode,spek-config}/page.tsx` | SNode Server and Spek Config admin pages |
| `apps/backend/src/workflows/{qris,cloud,hub,feedback,agent}/**` | Create/update/expire/delete/reply/status/chat/report workflows with compensations |
| `apps/backend/src/jobs/expire-qris-payments.ts` | Every-minute QRIS expiry sweep |
| `apps/backend/src/jobs/stock-monitoring.ts` | Every-15-minute Smart Monitoring stock scan |
| `apps/backend/src/migration-scripts/*.ts` | Initial seed, region policies, IDR/Indonesia, QRIS settings, Hub projects, Agent defaults/skills |
| `integrations/n8n/sware-smart-monitoring-workflow.json` | Importable n8n workflow (Webhook -> Telegram -> Respond) |
| `apps/backend/src/admin/lib/agent-api.ts` | Admin Overview/Agent/Automation types + fetch helpers |
| `apps/backend/src/admin/components/agent/**` | Agent chat, Smart Monitoring, markdown viewer, green revenue chart, skill editor modal |
| `apps/backend/src/admin/routes/{overview,automation}/page.tsx` | Overview dashboard and Automation settings/skills pages |
| `apps/backend/src/scripts/{seed-demo-products,seed-digital-catalog}.ts` | Optional demo seed + idempotent digital catalog seed |
| `apps/backend/src/api/store/custom/route.ts` | Placeholder store route returning 200 |
| `apps/backend/src/api/admin/custom/route.ts` | Placeholder admin route returning 200 |
| `apps/backend/jest.config.js` | Jest config; test match selected via `TEST_TYPE` |

### Storefront
| File | Responsibility |
|---|---|
| `apps/storefront/next.config.js` | Headers, markdown rewrites, image config, ignores TS build errors |
| `apps/storefront/check-env-variables.js` | Fails build/start if publishable key missing |
| `apps/storefront/src/middleware.ts` | Country routing, region cache, cache-id cookie |
| `apps/storefront/src/lib/config.ts` | SDK singleton, backend URL/key, locale header injection |
| `apps/storefront/src/lib/search-client.ts` | InstantSearch adapter, index name, price currency helpers |
| `apps/storefront/src/lib/constants.tsx` | Payment provider ID mapping and helpers |
| `apps/storefront/src/lib/data/*` | Server data/actions for Medusa Store API |
| `apps/storefront/src/lib/util/cookies.ts` | Auth/cart/cache/customer cookies |
| `apps/storefront/src/lib/util/server-cart.ts` | Cart creation/activation, region resolution, variant validation |
| `apps/storefront/src/lib/util/site.ts` | Store name, origin, country code helpers |
| `apps/storefront/src/lib/util/store-policies.ts` | Region metadata -> policy model + schema.org builders |
| `apps/storefront/src/lib/ucp/*` | UCP/MCP agent commerce implementation |
| `apps/storefront/src/lib/data/hub.ts` | SWare Hub Store API reads |
| `apps/storefront/src/modules/hub/**` | Hub project card, list template, detail template |
| `apps/storefront/src/modules/testimonials/**` | Testimoni list card + template |
| `apps/storefront/src/modules/common/components/need-help/index.tsx` | Need Help report toggle/form |
| `apps/storefront/src/modules/order/components/{testimonial-section,order-help-reports}/**` | Order testimonial form/read-only card + report status list |
| `apps/storefront/src/lib/data/feedback.ts` | Testimonial/help report server actions + reads |
| `apps/storefront/src/app/[countryCode]/(main)/hub/**` | `/hub` list and `/hub/[handle]` detail pages |
| `apps/storefront/src/app/[countryCode]/(main)/testimoni/**` | `/testimoni` list page |
| `apps/storefront/src/app/api/{payment-proof,cloud-download,hub-asset}/**` | Authenticated proof/download and public Hub media proxies |
| `apps/storefront/src/app/[countryCode]/(main)/layout.tsx` | Nav/Footer wrapper, cart banner/nudge |
| `apps/storefront/src/modules/store/templates/index.tsx` | Store listing InstantSearch setup |
| `apps/storefront/src/modules/products/templates/*` | Product page UI |
| `apps/storefront/src/modules/products/components/product-actions/index.tsx` | Variant selection and add-to-cart form/JS |
| `apps/storefront/src/modules/checkout/components/payment-*` | Stripe/Adyen/manual payment UI |
| `apps/storefront/src/app/api/payment-return/route.ts` | Payment redirect return handler |
| `apps/storefront/src/lib/data/customer.ts` | Customer auth/account server actions |
| `apps/storefront/src/app/llms.txt/route.ts`, `src/app/[countryCode]/.../markdown/route.ts`, `src/app/ucp/**`, `src/app/buy/[items]/route.ts` | Agent/SEO integration routes |
| `apps/storefront/src/styles/globals.css`, `tailwind.config.js` | Styling and Tailwind tokens |
| `RE-DESIGN.md` (repo root) | Visual specification for pending redesign |

---

## 6. Dependencies and Integrations

### Core framework
- Backend: `@medusajs/medusa` 2.25.3, `@medusajs/framework`, `@medusajs/cli`, `@medusajs/admin-sdk`, `@medusajs/admin-shared`, `@medusajs/dashboard`, `@medusajs/caching`, `@medusajs/draft-order` (installed but not configured in `medusa-config.ts`), `@medusajs/ui` 4.3.7, React 19.3.1, Zod 4.6.7.
- Storefront: `next` 16.5.1, `react`/`react-dom` 19.3.1, TypeScript ^6.0.3, `@medusajs/js-sdk` 2.25.3, `@medusajs/types` 2.25.3, `@medusajs/icons` 2.25.3.

### UI and styling
- `tailwindcss` ^3, `@medusajs/ui-preset` 2.25.3, `tailwindcss-radix`, `postcss`, `autoprefixer`; `@headlessui/react` (dialogs, popovers, radio groups); `@radix-ui/react-accordion`, `@radix-ui/react-slider`; `clsx`; `@medusajs/icons`; `react-country-flag`; local `common/components/ui` primitives.

### State/UI utilities
- No Redux/Zustand. React context/hooks; `lodash` helpers; `qs` dependency; `server-only`.

### API and data fetching
- `@medusajs/js-sdk`, `@medusajs/types`; `@medusajs/instantsearch-adapter` 2.25.3, `instantsearch.js` 4.113.0, `react-instantsearch` ^7.46.0 (client-side search UI).
- `pg` / `@types/pg` installed in storefront (no direct DB usage found in app code).

### Payments and external integrations
- `@stripe/stripe-js` / `@stripe/react-stripe-js` for Stripe-like providers (Stripe or Medusa Payments).
- `@adyen/adyen-web` for Adyen Drop-in.
- Backend has no Stripe/Adyen/Medusa Payments provider configured in `medusa-config.ts`; only seeded `pp_system_default` exists. Storefront payment UI is ready for providers once configured in Medusa.
- Medusa Cloud S3 env vars optionally extend Next image remote patterns.
- No external email/analytics/CMS integration code found; Medusa built-in notification/auth behavior applies.

### Utility/build
- Root: `turbo`, `eslint` 9, `@medusajs/eslint-plugin` 2.25.3, `prettier` 3.2.5, `jiti`, `ajv`, React dev deps.
- Backend tests: `@medusajs/test-utils`, `jest` 29, `@swc/jest`, `@swc/core`, `ts-node`, `yalc`.
- Storefront lint: `eslint-config-next` 16.5.1; Prettier config `{ "semi": false }`; `ansi-colors` for env check; `@babel/core`, `babel-loader` dev deps.

---

## 7. Environment Configuration Reference

> Names and purposes only. Never copy values from `.env` / `.env.local` into docs, logs, or commits.

### Backend (`apps/backend`)
Seen in `.env.template` and/or local `.env`:
- `DATABASE_URL` — PostgreSQL connection string used by Medusa.
- `STORE_CORS` — allowed storefront origins (`http://localhost:8000` in template).
- `ADMIN_CORS` — allowed admin origins (`http://localhost:5173`, `http://localhost:9000` in template).
- `AUTH_CORS` — allowed auth origins (`http://localhost:5173`, `http://localhost:9000` in template).
- `JWT_SECRET` — JWT signing secret.
- `COOKIE_SECRET` — cookie signing secret.
- `REDIS_URL` — present in template/local env; not referenced by `medusa-config.ts`.
- `SWARE_STORAGE_DIR` — optional absolute path overriding the default local storage root (valid for deployment volume).
- `SWARE_ADMIN_URL` — optional public base URL of the admin dashboard used for Smart Monitoring/Telegram action buttons (fallback `ADMIN_URL`, then `http://lvh.me:9000`).
- `SWARE_N8N_SYNC_URL` — optional explicit URL for the Telegram dashboard snapshot sync webhook; otherwise derived from `n8n_webhook_url` as `/webhook/sware`.
- `SNODE_API_URL` — SNode Application API base URL (e.g. `https://<panel>/api/application`).
- `SNODE_API_KEY` — SNode Application API key (`papp_...`, read+write).
- `SNODE_PANEL_URL` — optional public SNode panel URL shown in the admin dashboard.
- `SNODE_DEFAULT_EGG_NAME` — optional egg name used by quick-create (default `Node.js generic`).
- `DB_NAME` — present in template; not referenced by `medusa-config.ts`.
- `AUTH_MFA_ENCRYPTION_KEY` — present in local env (MFA encryption key); not in template.
- `MEDUSA_ADMIN_ONBOARDING_TYPE`, `MEDUSA_ADMIN_ONBOARDING_NEXTJS_DIRECTORY` — present in local env (admin onboarding hints); not in template.

### Storefront (`apps/storefront`)
Seen in local `.env.local` and/or code:
- `NEXT_PUBLIC_MEDUSA_BACKEND_URL` — backend base URL; code default `http://localhost:9000`.
- `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` — required publishable API key (validated at build/start).
- `NEXT_PUBLIC_DEFAULT_REGION` — default country code; default `dk` in middleware/code.
- `NEXT_PUBLIC_BASE_URL` — public storefront origin used for canonical/absolute URLs; code fallback `https://localhost:8000` (`util/env.ts`) / request headers.
- `NEXT_PUBLIC_STRIPE_KEY` — Stripe publishable key for Stripe-like payments.
- `NEXT_PUBLIC_MEDUSA_PAYMENTS_PUBLISHABLE_KEY` — publishable key for Medusa Payments.
- `NEXT_PUBLIC_ADYEN_CLIENT_KEY` — Adyen client key.
- `NEXT_PUBLIC_ADYEN_ENVIRONMENT` — `test` (default) or `live`.
- `MEDUSA_CLOUD_S3_HOSTNAME`, `MEDUSA_CLOUD_S3_PATHNAME` — optional Medusa Cloud S3 image host/path allowlist in `next.config.js`.
- `NODE_ENV` — standard Node/Next env.
- Note: `README.md` references `apps/storefront/.env.template`, but no `.env.template` file exists in the repository.

### Ports and CORS
- Backend dev (`medusa develop`): default `9000`; Admin `http://localhost:9000/app`.
- Storefront dev (`next dev -p 8000`) and start (`next start -p 8000`): `8000`.
- Backend CORS must allow the storefront origin (`http://localhost:8000` in template) for browser/API communication; server-side SDK calls do not depend on browser CORS.

---

## 8. Development and Build Commands

Use npm from the repo root unless noted. Turbo task graph: `build` (`dependsOn: ^build`, outputs `dist/**`, `.next/**`), `dev` (persistent, no cache), `start` (`dependsOn: ^build`), `lint` (no outputs), `test` (no outputs), `seed` (no outputs).

### Install
```bash
npm install
```

### Root scripts (`package.json`)
```bash
npm run dev               # turbo dev (backend + storefront)
npm run backend:dev       # turbo dev --filter=@dtc/backend
npm run storefront:dev    # turbo dev --filter=@dtc/storefront
npm run build             # turbo build
npm run start             # turbo start (builds via task dependency then starts)
npm run lint              # turbo lint
npm run test              # turbo test (no app defines a plain "test" script -> effectively runs nothing)
npm run backend:seed      # turbo seed --filter=@dtc/backend (backend has no "seed" script -> currently not wired)
```

### Backend (`apps/backend/package.json`)
```bash
cd apps/backend
npm run dev                        # medusa develop (port 9000)
npm run build                      # medusa build
npm run start                      # medusa start
npm run lint                       # medusa lint
npm run test:unit                  # unit specs: src/**/__tests__/**/*.unit.spec.[jt]s (currently none found)
npm run test:integration:modules   # src/modules/*/__tests__/** (no custom modules/tests currently)
npm run test:integration:http      # integration-tests/http/*.spec.[jt]s (none found)
```
(Those scripts set `TEST_TYPE` and `NODE_OPTIONS` for Jest; use Git Bash/Unix-style env syntax as written. No `test` script is defined.)

Database/admin CLI (via installed Medusa CLI):
```bash
cd apps/backend
npx medusa db:migrate                                       # migrations + migration-scripts (initial seed/policy backfill)
npx medusa db:generate <module-name>                        # only when a custom module exists
npx medusa user -e <email> -p <password>                    # create admin user
npx medusa exec ./src/scripts/seed-demo-products.ts         # optional demo products
```
`README.md` also shows `pnpm medusa ...`; with this repo use `npx medusa ...` or `npm exec medusa ...`.

### Storefront (`apps/storefront/package.json`)
```bash
cd apps/storefront
npm run dev        # next dev -p 8000
npm run build      # next build (TypeScript errors ignored per next.config.js)
npm run start      # next start -p 8000
npm run lint       # eslint .
npm run analyze    # ANALYZE=true next build (Unix-style env var syntax)
```
No storefront test script/test suite exists. No dedicated `format` script; `prettier` is installed (`npx prettier --write ...` if needed).

---

## 9. Data Flow Between Storefront and Backend

1. **Region routing:** Browser request -> Next middleware fetches Medusa `/store/regions` -> validates/redirects country prefix -> page renders with `getRegion(countryCode)`.
2. **Server reads:** Server Components/actions -> `sdk.client.fetch` or namespaced SDK (`sdk.store.*`) -> Medusa backend `http://localhost:9000/store/*` with `x-publishable-api-key` (and optional `x-medusa-locale`, `Authorization: Bearer <jwt>`). Next fetch cache tagged `tag-${_medusa_cache_id}`; mutations revalidate tags with `revalidateTag(..., { expire: 0 })`.
3. **InstantSearch listing:** Browser InstantSearch components -> `createInstantSearchAdapter` client -> `POST /store/search` (backend middleware allows product index) -> backend search index returns hits/facets/stats. `Configure` sets 12 hits/page; URL routing preserves state.
4. **Product page:** Server component `listProducts` (Store API `/store/products` with calculated prices, inventory fields) -> render product/variants -> client `ProductActions` -> `addToCart` server action (`/store/carts`, `/store/carts/:id/line-items`) -> cart cookie -> revalidate cart tags; no-JS form fallback posts to `/[countryCode]/cart/add` route.
5. **Cart/checkout:** Cart cookie `_medusa_cart_id` -> `retrieveCart`; updates via server actions; checkout fetches shipping options and payment providers from backend; payment session initiated via SDK; Stripe confirms client-side then `/api/payment-return` places order; Adyen submits client data to payment session -> completes cart (possible 3DS action) or redirects to `/api/payment-return`; manual/test calls `placeOrder` (`/store/carts/:id/complete`) -> redirect to order confirmation and cart cookie removed.
6. **Account:** Login/register through Medusa auth (`/auth/customer/emailpass/*`, `/store/customers`, `/auth/verification/*`); JWT stored in `_medusa_jwt`; account reads use `Authorization` header; cart transferred to customer on login.
7. **Agent/UCP:** Agent calls `/.well-known/ucp` -> uses `/ucp/mcp` (JSON-RPC) or `/ucp/v1/*` -> server-side operations call Medusa Store API (product list, cart CRUD, checkout details) -> buyer receives `continue_url` (`/{country}/cart/resume/{cartId}`) to pay in storefront; UCP cart can also be created by `/buy/{items}` permalink.
8. **SEO/agent content:** `/llms.txt`, `/sitemap.xml`, product `.md` route and structured data are generated server-side from Store API data and region metadata.
9. **Region policies:** Region metadata (`return_window_days`, `free_returns`, `shipping_rate`, handling/transit days) -> storefront `getStorePolicies` -> policy pages and product JSON-LD.

---

## 10. Current Implementation Status

### Implemented and working (per inspection)
- Monorepo npm/Turbo setup; backend Medusa 2.25.3 and Next.js 16.5.1 storefront.
- Backend default Medusa commerce capabilities; DB migrations/seed via `db:migrate`; store policies metadata backfill; IDR/Indonesia seed; digital catalog seed; SWare Hub project seed; optional demo product script.
- Custom product search index + `/store/search` middleware.
- Custom modules `qris`, `cloud`, `hub`, `feedback`, `agent` with migrations, services, workflows, admin pages (`/app/settings/qris`, `/app/cloud-storage`, `/app/hub`, `/app/testimoni`, `/app/reports`, `/app/overview`, `/app/automation`) and order widgets; Quick Reply templates for testimonial replies and order notes (CRUD + drag reorder); local persistent file storage for payment proofs, cloud files and Hub media; QRIS status `COMPLETED` terminal state with `completed_at`.
- AI Admin Copilot: Overview analytics from real database, session-scoped chat with OpenAI-compatible endpoint, markdown/code rendering, quick action buttons, slash-triggered markdown Skills (seeded REVIEW/ANALYTICS/SUPPORT), Smart Monitoring reports (stock/rating/help/test events) with n8n webhook forwarding + importable n8n workflow JSON.
- Storefront region/country routing, home, catalog listing (InstantSearch on `/store`; server lists on category/collection/search), product detail/variants/gallery/related, cart, digital-only checkout with manual QRIS payment + payment proof + confirmation, order details with Digital Downloads + Testimoni form + Need Help/report statuses, account/login/register/addresses/orders/transfers/email verification, SWare Hub list/detail pages, Testimoni list page, nationwide policy pages, SEO/JSON-LD/sitemap/robots, llms.txt, product Markdown, UCP REST+MCP profile and cart permalink.
- SWare Brutalist-Tech redesign from `RE-DESIGN.md`: tokens/theme system, ticker + header, desktop/mobile navigation (including `SWare Hub` and `Orders` entries), category grid, shared `ProductCard` with description snippet, 1:1 product media, editorial hero, divider-based product grid and filters drawer, redesigned PDP/cart/checkout/account/footer.
- Docs: `AGENTS.md`, `CLAUDE.md`, `README.md`, `RE-DESIGN.md`, `STRUCTURE.md`, `changelogs/0001-0011`.

### New storefront files added by the redesign
`src/modules/common/components/{theme-provider,theme-switcher,breadcrumbs,section-heading}/index.tsx`, `src/modules/layout/components/{ticker,nav-links}/index.tsx`, `src/modules/products/components/product-card/index.tsx`, `src/modules/home/components/category-grid/index.tsx`, `src/modules/hub/**`, `src/lib/data/hub.ts`, `src/lib/util/hub.ts`.

### Not implemented / placeholders
- SWare Hub icons and preview images are placeholders until uploaded through `/app/hub`; seeded projects have no icon link/URL.
- Home Testimoni section falls back to the existing demo/simulated testimonials when no real testimonials exist; real previews omit admin replies, and page home uses ISR (`force-static`, `revalidate = 60`) so new testimonials can take up to ~60s to appear on home.
- Testimonial page cards intentionally omit profile photos/avatars (both customer and admin), per requirement; name, rating, message, date, and admin reply name/text/date are shown.
- Help reports have no admin delete endpoint; admin can change status only. Guest reports use `Guest` as display name.
- Storefront policy pages `/terms`, `/privacy`, `/contact` still render placeholder copy (`PlaceholderNotice`); missing `/customer-service` route unchanged.
- Module links: none; custom modules reference IDs directly.
- Subscribers: none.
- Stripe/Adyen/Medusa Payments provider configuration in backend (storefront UI exists, but providers must be configured/registered in Medusa before they appear).
- Storefront automated tests and backend test specs (Jest harness only).
- Working root `backend:seed` script (backend lacks matching `seed` script).
- Storefront `.env.template` referenced by README (file absent).
- Active OpenTelemetry instrumentation (all commented out).

---

## 11. Known Limitations and Risks Discovered

- **README drift:** README says pnpm; repo uses npm (`packageManager`, `package-lock.json`, `.npmrc` though `.npmrc` uses `auto-install-peers`). README references missing `apps/storefront/.env.template`.
- **`npm run test` / `npm run backend:seed`:** Turbo tasks exist but apps lack plain `test`/`seed` scripts, so these root commands do no useful work.
- **TypeScript build laxity:** `apps/storefront/next.config.js` sets `typescript.ignoreBuildErrors: true`; run `npx tsc --noEmit` or fix errors manually when changing TS. `next build` will not catch type errors.
- **Search index limitations:** only EUR/USD prices indexed (hardcoded in both backend and storefront); price-list changes/dates and some batch link workflows emit no reindex events (TODOs in `src/search/product.ts`); category/refinement counts depend on index freshness.
- **UCP/MCP limitations:** in-memory idempotency cache only works per process/instance and resets on restart; payment cannot be completed through API (by design, buyer pays at continue_url); UCP version/behavior depends on the custom implementation in `lib/ucp`.
- **Locale:** storefront supports `_medusa_locale` and `/store/locales`, but backend config has no localization module configured; behavior degrades gracefully if endpoint is absent.
- **Payment return:** Stripe/Adyen flows rely on session provider data shapes and backend provider configuration; only `pp_system_default` is seeded. Adyen requires `NEXT_PUBLIC_ADYEN_CLIENT_KEY`; Stripe-like requires `NEXT_PUBLIC_STRIPE_KEY` or `NEXT_PUBLIC_MEDUSA_PAYMENTS_PUBLISHABLE_KEY` (errors shown otherwise).
- **Cart/cookie behavior:** redirect-based payments require `sameSite: "lax"` cookies (documented in `cookies.ts`) — do not change to `strict` without re-testing iDEAL/Bancontact/3DS returns.
- **Loading skeletons on InstantSearch:** `StoreHits` shows skeleton on paging while retaining previous items; behavior tested via hooks but no automated tests exist.
- **Frontend compatibility:** Next.js 16.5.1 has breaking changes vs older training data; `apps/storefront/AGENTS.md` instructs reading `node_modules/next/dist/docs/` before coding. Backend should read installed `node_modules/@medusajs/*/AGENTS.md` for exact APIs.
- **Seller/admin onboarding:** `lib/data/onboarding.ts` hardcodes `http://localhost:7001/a/orders/...` (upstream starter leftover); not wired to production.
- **Stubbed cart functions:** `applyGiftCard`, `removeDiscount`, `removeGiftCard` in `lib/data/cart.ts` are commented out/empty.
- **Git:** repo has .git; check git status before assuming clean state (previous task work may be uncommitted).
- **Environment:** local `.env`/`.env.local` contain secrets and extra keys not in templates; never print or commit.
- **Pre-existing verification debt (storefront):** `npx tsc --noEmit` reports two existing `SearchClient` type errors in `modules/layout/components/search/index.tsx` and `modules/store/templates/index.tsx` (build ignores TS errors); `npx eslint .` reports pre-existing errors in `src/lib/data/cart.ts` (stubbed gift-card/discount functions, `any`/unused args, `@ts-ignore`) and several React hook warnings. Redesign did not introduce new type or lint errors.
- **Policy placeholders:** `/terms`, `/privacy`, `/contact` are still placeholder content (restyled as SWare pages); replace before launch.
- **Local file storage:** payment proofs, cloud files and SWare Hub media are written to `.sware-storage/` (or `SWARE_STORAGE_DIR`). A redeploy without a persistent volume loses binaries while DB rows remain; production needs persistent storage/object storage. Stored media is served through authenticated admin routes and public Hub proxies, never as direct filesystem paths.
- **Feedback/testimonial lifecycle:** `POST /store/testimonials` requires customer auth, order ownership, QRIS status `COMPLETED`, and is limited to one testimonial per order; users have no edit/delete actions (admin-only delete via dashboard). `CONFIRMED -> COMPLETED` is the only transition into `COMPLETED`; `COMPLETED` is terminal. Cloud download eligibility accepts both `CONFIRMED` and `COMPLETED` payment statuses.
- **Quick Replies:** stored in `quick_reply` table with `kind` separating `testimonial` replies from `order_note` notes; the picker inserts template text by appending to existing textarea content with a newline (never overwrites typed text); per-template edit opens the Settings modal focused on that template; ordering uses native HTML5 drag events on a grip handle (no extra dnd dependency) and persists via `/admin/quick-replies/reorder`.
- **Need Help placement:** reusable toggle exists in footer (all pages), home closing CTA, product page, and order detail (inside testimonial section when completed, and as a standalone block for other statuses); report status list on order detail is fetched with customer auth so guests see no list.
- **Agent/n8n limitations:** API key, n8n secret, and Telegram chat id are stored in the `agent_setting` DB row (API key/secret are never returned in API responses; no encryption at rest). Chat requests send a compact DB snapshot limited to 200 products / 250 customers / 120 orders / 100 testimonials & reports / 150 QRIS payments / 100 cloud files; data beyond limits is not visible to the agent. The Telegram agent uses the same snapshot builder via `telegram-sync.ts`, refreshed every 5 minutes by `telegram-snapshot-sync` (or manually via `POST /admin/agent/telegram/sync`), so Telegram answers can lag up to ~5 minutes behind the database. Telegram `/ask` and `/plan` call the OpenAI-compatible endpoint directly from n8n using the API key injected in the `SWare AI Chat` node header and the `ai_endpoint`/`ai_model` values in the snapshot; changing the API key in Automation requires updating the remote n8n node header, while base URL/model changes propagate on the next sync. The sync webhook validates `X-SWare-Secret`; the Telegram webhook validates `X-Telegram-Bot-Api-Secret-Token`, and only `telegram_chat_id` (fallback `6967537825`) is authorized. The remote n8n workflow stores the bot token, webhook secret, sync secret, and AI key in node parameters; the repo JSON intentionally uses env placeholders. Chat history keeps the last 30 messages of the active session as model context (all messages remain stored until session deletion); Telegram commands are stateless (no cross-command history). Monitoring AI generation has a 20s timeout and falls back to deterministic Telegram Markdown without emoji; n8n webhook timeout is 8s and failures do not block report storage. Stock monitoring only evaluates `published` products whose variants use managed inventory (unlimited/unmanaged digital variants are skipped); stock events dedupe per product for 6 hours. Analytics revenue is based on QRIS payments with status `CONFIRMED|COMPLETED` and uses IDR when present, otherwise the most common paid currency; charts do not convert mixed currencies. Customer testimonial/help-report requests await the monitoring dispatch when enabled (AI generation timeout 20s + n8n webhook timeout 8s), so slow AI/n8n endpoints can add latency to those customer submissions. The remote n8n workflow (`SWare Smart Monitoring`, ID `oTGX0I53tQPY12b7`) has the bot token and secrets embedded directly; the repo JSON uses `$env.*` placeholders and must be injected at deploy. Telegram inline URL buttons reject `localhost`; default `http://lvh.me:9000` is accepted by Telegram but resolves to the user's local machine, so production must set `SWARE_ADMIN_URL` to a public admin URL for working buttons.
- **SWare Hub media:** icons/previews are optional placeholders; storefront falls back to initials when no icon is uploaded. Preview images render at a fixed container height with `width: auto` and horizontal scrolling.
- **Storefront `.env.template`:** still absent (README drift) — `.env.local` holds working keys locally.

---

## 12. Safe Modification Guidelines

- **Do not modify** `node_modules/`, build outputs (`apps/backend/.medusa/`, `.next/`, `dist/`, `.turbo/`), lockfile (`package-lock.json`) manually, or env files (`.env`, `.env.local`) except to add documented variable names to templates if needed.
- **Preserve backend/storefront separation:** backend owns commerce data, auth, pricing, inventory, workflows; storefront calls Medusa APIs/server actions. Do not add raw DB access in storefront or bypass Medusa workflows with direct SQL.
- **Backend business logic:** put new logic in `apps/backend/src/workflows` (create workflow/steps) and/or custom modules under `src/modules/<name>` with migrations (`medusa db:generate`); register modules in `medusa-config.ts`; use `core-flows` for mutations so links/events stay consistent. Existing search index events need updating if new entities affect product projections.
- **Storefront design work:** read `RE-DESIGN.md` first. It is the visual specification; do not silently change its direction. Prefer extending/reusing `modules/common` primitives and existing feature components rather than duplicating markup. Keep Tailwind design tokens deliberate; note dark theme is specified but not implemented — implement theme system coherently if requested.
- **Do not break commerce flows while restyling:** preserve product variant selection, no-JS `/cart/add` form, cart cookie/cache revalidation, checkout step query params, payment wrappers, account parallel routes, region/country middleware, and agent/SEO endpoints.
- **Adding dependencies:** check existing stack first (Next/React, Tailwind + Radix/HeadlessUI, Medusa SDK/UI, lodash, clsx, qs). Add backend deps in `apps/backend`, storefront deps in `apps/storefront`; never add a second lockfile.
- **API communication changes:** update `lib/config.ts`, `lib/data/*`, middleware, and any cache tags together; keep `x-publishable-api-key` and `Authorization` headers intact; verify CORS and publishable key scope.
- **Search changes:** keep backend `PRICE_CURRENCIES` and storefront `SEARCH_PRICE_CURRENCIES` in sync; if adding facets/fields, update backend index schema and reindex; update `store-refinements` attributes accordingly.
- **Migrations:** never edit existing migration scripts without understanding re-run behavior; add new migration scripts/scripts instead. Seed scripts are idempotent by design — preserve that.
- **Docs:** update `STRUCTURE.md` whenever architecture, routes, components, dependencies, or configuration change significantly. Keep `AGENTS.md` rules intact and extend with app-specific guidance as needed.
- **Verification:** after changes run relevant lint/build (`npm run lint`, backend/storefront build where safe) and any available tests; fix errors introduced by your changes before finishing.

