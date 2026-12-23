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
  - `STRUCTURE.md` — this file.
  - `changelogs/` — sequential root-level task changelogs (`0001.txt`, ...); mandatory policy in `AGENTS.md`.
- **Git:** no `.git` directory observed in the workspace.

Backend is a lightly customized Medusa v2 installation: default commerce modules, a custom product search index, region policy metadata helpers, migration scripts, and placeholder custom API routes. Storefront is the Medusa Next.js starter extended with InstantSearch product listing, UCP/MCP agent endpoints, product Markdown responses, store-policy pages, SEO/structured data, locale/currency support, and Stripe/Adyen payment UI.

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
    │       ├── admin/                # No widgets/routes; scaffold READMEs + i18n/index.ts
    │       ├── api/
    │       │   ├── README.md
    │       │   ├── middlewares.ts    # configureStoreSearch on POST /store/search
    │       │   ├── admin/custom/route.ts   # GET 200 placeholder
    │       │   └── store/custom/route.ts   # GET 200 placeholder
    │       ├── jobs/README.md        # No jobs implemented
    │       ├── lib/region-store-policies.ts
    │       ├── links/README.md       # No custom links implemented
    │       ├── migration-scripts/
    │       │   ├── initial-data-seed.ts
    │       │   └── region-store-policies.ts
    │       ├── modules/README.md     # No custom modules implemented
    │       ├── scripts/seed-demo-products.ts
    │       ├── search/
    │       │   ├── product.ts        # defineSearchIndex("product", ...)
    │       │   └── helpers/{option-values.ts, pricing.ts, resolve-product-ids.ts}
    │       ├── subscribers/README.md # No subscribers implemented
    │       └── workflows/README.md   # No custom workflows implemented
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
            │   ├── api/payment-return/route.ts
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
            │           ├── verify-account/page.tsx
            │           └── {shipping,returns,terms,privacy,contact}/page.tsx
            ├── lib/
            │   ├── config.ts         # Medusa JS SDK + locale header injection
            │   ├── constants.tsx     # Payment provider ID mapping/helpers
            │   ├── search-client.ts  # InstantSearch adapter -> POST /store/search
            │   ├── hooks/{use-in-view.tsx, use-search-settled.tsx, use-toggle-state.tsx}
            │   ├── context/modal-context.tsx
            │   ├── data/{adyen,cart,categories,collections,cookies,customer,fulfillment,locale-actions,locales,onboarding,orders,payment,products,regions,store-policies,variants}.ts
            │   ├── ucp/{ucp.ts, operations.ts, mcp.ts}
            │   └── util/{cart-events,compare-addresses,env,get-locale-header,get-percentage-diff,get-product-price,inventory,isEmpty,medusa-error,money,payment-error,product,product-markdown,product-option-filters,product-structured-data,repeat,server-cart,site,sort-products,store-policies}.ts
            ├── modules/
            │   ├── account/          # Login/register, profile, addresses, orders, verify, transfer
            │   ├── cart/             # Cart templates/items/summary/preview, empty state
            │   ├── categories/       # Category template
            │   ├── checkout/         # Addresses, shipping, payment (Stripe/Adyen/manual), review, summary
            │   ├── collections/      # Collection template
            │   ├── common/           # UI primitives, icons, inputs, modal, localized link
            │   ├── home/             # Hero, featured product rails
            │   ├── layout/           # Nav, footer, side menu, cart button/dropdown, search, selectors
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
- No `modules`, `plugins`, `redisUrl`, event-bus, cache, storage, or payment-provider overrides are configured in this file. Default Medusa core modules/providers apply (e.g. `pp_system_default`).

### 3.2 API routes
File-based Medusa routes under `src/api`:
- `GET /store/custom` — `src/api/store/custom/route.ts`; returns HTTP 200 with no body (template placeholder).
- `GET /admin/custom` — `src/api/admin/custom/route.ts`; returns HTTP 200 with no body (template placeholder).
- Standard Medusa Store/Admin API routes are supplied by `@medusajs/medusa` and are not re-declared here.
- `src/api/middlewares.ts` applies `configureStoreSearch({ allowed_indexes: { product: true } })` to `POST /store/search`.
- No custom body validators, auth middleware, or route loaders exist.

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
Not implemented (dirs contain only scaffold `README.md` unless noted):
- Custom modules: none (`src/modules/` only README).
- Module links: none (`src/links/` only README).
- Custom workflows/steps: none (`src/workflows/` only README). Seeding uses built-in `@medusajs/medusa/core-flows`.
- Subscribers: none (`src/subscribers/` only README).
- Scheduled jobs: none (`src/jobs/` only README).
- Admin extensions/widgets/pages: none (`src/admin/` only scaffold READMEs, `i18n/index.ts`, `tsconfig.json`, `vite-env.d.ts`).
- Custom services/business-logic classes: none.
- Authentication: default Medusa auth (e.g. emailpass) only; no custom auth logic in backend.
- Integrations: no payment/shipping/storage/search-provider configuration beyond Medusa defaults and the custom product search index. Stripe/Adyen are not configured in `medusa-config.ts`.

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
  - Orders: confirmation `/[countryCode]/order/[id]/confirmed`; transfer pages under `/[countryCode]/order/[id]/transfer/[token]` (accept/decline).
  - `/[countryCode]/verify-account`: email verification landing.
  - Policy/content pages: `/shipping`, `/returns` derive values from region metadata; `/terms`, `/privacy`, `/contact` are placeholder notice + static copy.
- Non-localized API routes: `/api/payment-return`, `/buy/[items]`, `/llms.txt`, `/sitemap.xml`, `/robots.txt`, `/.well-known/ucp`, `/ucp/mcp`, `/ucp/v1/*`.

### 4.4 Layout, reusable components, styling
- Feature modules under `src/modules/<feature>`: `account`, `cart`, `categories`, `checkout`, `collections`, `common`, `home`, `layout`, `order`, `policies`, `products`, `search`, `shipping`, `skeletons`, `store`.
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
- **Catalog:** `/store` uses search index; categories/collections/search page use Store API product list. Category/collection pages support `sortBy`, `page`, `optionValueIds`. Product cards use `ProductPreview`, `Thumbnail`, price formatting via money utils.
- **Product detail:** variant selection by option IDs, preselected in-stock variant or first variant, `?v_id=` URL sync, stock via `isVariantInStock`, no-JS form posts to `/[countryCode]/cart/add`, JS adds via `addToCart` server action. Related products, variant image gallery, product tabs, JSON-LD/OG metadata.
- **Cart:** cookie-backed cart ID; server actions `getOrSetCart`, `addToCart`, `updateLineItem`, `deleteLineItem`, `setShippingMethod`, `applyPromotions`, `initiatePaymentSession`, `setAddresses`, `placeOrder`, `updateRegion`; cart dropdown and mismatch banner. Gift card/discount removal helpers are commented out/empty stubs.
- **Checkout:** multi-step form (`step=address|delivery|payment|review`), shipping options from `/store/shipping-options`, payment providers from `/store/payment-providers`, `PaymentWrapper` for Stripe/Medusa Payments, `PaymentButton` dispatches Stripe-like / Adyen / manual (`pp_system_default`) / default disabled.
  - Stripe-like: `NEXT_PUBLIC_STRIPE_KEY` or `NEXT_PUBLIC_MEDUSA_PAYMENTS_PUBLISHABLE_KEY`; Stripe Payment Element; `confirmPayment` with `redirect: "if_required"`, return URL `/api/payment-return`.
  - Adyen: `@adyen/adyen-web` Drop-in (Card, Apple Pay, Google Pay) using `NEXT_PUBLIC_ADYEN_CLIENT_KEY`/`NEXT_PUBLIC_ADYEN_ENVIRONMENT`; `submitAdyenPayment` server action updates payment session and completes cart; return URL `/api/payment-return?redirectResult=...`.
  - Manual: test payment button (dev helper) calls `placeOrder`.
  - `/api/payment-return` handles Stripe PaymentIntent return and Adyen redirect return; validates session data, sets cart cookie, places order or redirects back with errors.
- **Account:** register/login via `sdk.auth.register`/`login` (customer + emailpass); email verification flow stores pending customer in cookie and creates customer on login; JWT httpOnly cookie (`sameSite: lax`); profile update, addresses CRUD, order list/details, order transfer request/accept/decline, sign out. Account layout footer links to `/customer-service`, but no such route exists.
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
| `apps/backend/medusa-config.ts` | Database URL, HTTP CORS/secrets; no modules/plugins configured |
| `apps/backend/package.json` | Medusa scripts (`build`, `start`, `dev`, `lint`, three test modes) and deps |
| `apps/backend/src/api/middlewares.ts` | Applies store-search middleware to `POST /store/search` |
| `apps/backend/src/search/product.ts` | Product search index schema, events, seed/consume hooks |
| `apps/backend/src/search/helpers/*.ts` | Option value flattening, pricing fields/load, event->product ID resolution |
| `apps/backend/src/lib/region-store-policies.ts` | Store-policy metadata defaults/types |
| `apps/backend/src/migration-scripts/initial-data-seed.ts` | Initial store/region/shipping/catalog seed on migrate |
| `apps/backend/src/migration-scripts/region-store-policies.ts` | Backfills policy metadata on regions |
| `apps/backend/src/scripts/seed-demo-products.ts` | Optional 50-product demo seed (`medusa exec`) |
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
- Backend default Medusa commerce capabilities; DB migrations/seed via `db:migrate`; store policies metadata backfill; optional demo product script.
- Custom product search index + `/store/search` middleware.
- Storefront region/country routing, home, catalog listing (InstantSearch on `/store`; server lists on category/collection/search), product detail/variants/gallery/related, cart, multi-step checkout with Stripe-like/Adyen/manual UI, account/login/register/addresses/orders/transfers/email verification, policy pages, SEO/JSON-LD/sitemap/robots, llms.txt, product Markdown, UCP REST+MCP profile and cart permalink.
- SWare Brutalist-Tech redesign from `RE-DESIGN.md`: tokens/theme system, ticker + header, desktop/mobile navigation, category grid, shared `ProductCard`, 1:1 product media, editorial hero, divider-based product grid and filters drawer, redesigned PDP/cart/checkout/account/footer, footer/account/category rebranded from Medusa Store to SWare; no new dependencies added.
- Docs: `AGENTS.md`, `CLAUDE.md`, `README.md`, `RE-DESIGN.md`, now `STRUCTURE.md`.

### New storefront files added by the redesign
`src/modules/common/components/{theme-provider,theme-switcher,breadcrumbs,section-heading}/index.tsx`, `src/modules/layout/components/{ticker,nav-links}/index.tsx`, `src/modules/products/components/product-card/index.tsx`, `src/modules/home/components/category-grid/index.tsx`.

### Not implemented / placeholders
- Storefront policy pages `/terms`, `/privacy`, `/contact` still render placeholder copy (`PlaceholderNotice`); backend payment providers and missing `/customer-service` route unchanged.
- Custom backend modules, module links, custom workflows, subscribers, scheduled jobs, custom services, admin widgets/pages.
- Custom backend API endpoints beyond the two placeholder `custom` GET routes and search middleware.
- Stripe/Adyen/Medusa Payments provider configuration in backend (storefront UI exists, but providers must be configured/registered in Medusa before they appear).
- Storefront customer-service page referenced by account layout (`/customer-service`).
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
- **Root workspace:** no git metadata; do not rely on git commands without verifying repo state.
- **Environment:** local `.env`/`.env.local` contain secrets and extra keys not in templates; never print or commit.
- **Pre-existing verification debt (storefront):** `npx tsc --noEmit` reports two existing `SearchClient` type errors in `modules/layout/components/search/index.tsx` and `modules/store/templates/index.tsx` (build ignores TS errors); `npx eslint .` reports pre-existing errors in `src/lib/data/cart.ts` (stubbed gift-card/discount functions, `any`/unused args, `@ts-ignore`) and several React hook warnings. Redesign did not introduce new type or lint errors.
- **Policy placeholders:** `/terms`, `/privacy`, `/contact` are still placeholder content (restyled as SWare pages); replace before launch.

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

