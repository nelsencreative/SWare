/**
 * Seeds the SWare digital catalog (4 products, 3 categories, 30 variants).
 *
 *   npx medusa exec ./src/scripts/seed-digital-catalog.ts
 *
 * Idempotent: target categories/products are matched by deterministic handle,
 * existing target products are updated in place, and old demo products are
 * unpublished (kept for historical order references) instead of deleted.
 */
import {
  batchLinkProductsToCategoryWorkflow,
  createProductsWorkflow,
  deleteProductCategoriesWorkflow,
  updateProductsWorkflow,
} from "@medusajs/medusa/core-flows"
import {
  ContainerRegistrationKeys,
  MedusaError,
  Modules,
  ProductStatus,
} from "@medusajs/framework/utils"
import type { ExecArgs } from "@medusajs/framework/types"

const TARGET_CATEGORY_HANDLES = [
  "panel-pterodactyl",
  "script-bot-whatsapp",
  "api-credit",
] as const

const OLD_DEMO_PRODUCT_HANDLES = [
  "t-shirt",
  "sweatshirt",
  "sweatpants",
  "shorts",
] as const

const OLD_DEMO_CATEGORY_HANDLES = [
  "shirts",
  "sweatshirts",
  "pants",
  "merch",
] as const

const OLD_DEMO_HANDLE_PREFIX = "demo-"

const PLACEHOLDER_PRICES = [
  { currency_code: "eur", amount: 10 },
  { currency_code: "usd", amount: 15 },
  // IDR is a zero-decimal currency, so 170000 is 170,000 IDR in major units.
  // eslint-disable-next-line @medusajs/prices-in-major-units
  { currency_code: "idr", amount: 170000 },
]

// Development placeholder conversion only for SKey non-USD storefront prices.
// USD sale price for SKey is explicitly 1:1 with the credit nominal.
const DEV_IDR_PER_USD = 17000

const PLACEHOLDER_METADATA = {
  pricing_status: "placeholder",
  pricing_note:
    "Development placeholder price. Final production pricing is pending owner decision.",
}

type CategoryDef = {
  name: string
  handle: string
  description: string
}

const CATEGORIES: CategoryDef[] = [
  {
    handle: "panel-pterodactyl",
    name: "Panel Pterodactyl",
    description:
      "Layanan penyewaan panel Pterodactyl legal yang dikelola Nelsen Creative.",
  },
  {
    handle: "script-bot-whatsapp",
    name: "Script Bot WhatsApp",
    description:
      "Script atau source code project bot WhatsApp buatan Nelsen Creative.",
  },
  {
    handle: "api-credit",
    name: "API & Credit",
    description:
      "Saldo dan credit layanan API digital dari Nelsen Creative.",
  },
]

type ProductDef = {
  title: string
  handle: string
  subtitle: string
  description: string
  categoryHandle: (typeof TARGET_CATEGORY_HANDLES)[number]
  metadata: Record<string, unknown>
  options: { title: string; values: string[] }[]
  variants: {
    title: string
    sku: string
    options: Record<string, string>
    prices: { currency_code: string; amount: number }[]
    metadata?: Record<string, unknown>
  }[]
}

const buildPanelProduct = (): ProductDef => {
  const durations = [
    { code: "7D", value: "7 Hari" },
    { code: "14D", value: "14 Hari" },
    { code: "30D", value: "30 Hari" },
  ]
  const specs = [
    { code: "6G-6G", value: "RAM 6GB / DISK 6GB" },
    { code: "8G-12G", value: "RAM 8GB / DISK 12GB" },
    { code: "10G-15G", value: "RAM 10GB / DISK 15GB" },
    { code: "20G-25G", value: "RAM 20GB / DISK 25GB" },
  ]

  const variants = durations.flatMap((duration) =>
    specs.map((spec) => ({
      title: `${duration.value} / ${spec.value}`,
      sku: `PANEL-${duration.code}-${spec.code}`,
      options: {
        "Masa Aktif": duration.value,
        Spesifikasi: spec.value,
      },
      prices: PLACEHOLDER_PRICES,
      metadata: {
        duration_days: Number(duration.code.replace("D", "")),
        specification: spec.value,
      },
    }))
  )

  return {
    title: "Panel Pterodactyl",
    handle: "panel-pterodactyl",
    subtitle: "Sewa panel Pterodactyl legal di VPS Nelsen Creative.",
    description: `Panel Pterodactyl adalah layanan penyewaan panel Pterodactyl legal yang di-hosting dan dikelola melalui VPS milik Nelsen Creative. Ditujukan untuk menjalankan bot WhatsApp, Discord, Telegram, dan aplikasi lain yang sesuai.

Informasi layanan:
- Infrastruktur VPS dikelola sendiri oleh Nelsen Creative.
- Spesifikasi server: Intel Xeon E5 v4, 8 Core / 32 GB RAM.
- Server stabil untuk kebutuhan bot dan aplikasi.
- Keamanan server diperhatikan.
- Private server/panel.
- Perlindungan script/source code dari akses pihak yang tidak berwenang sesuai batas teknis konfigurasi.
- Garansi selama masa aktif layanan.
- Refund tersedia jika terdapat kelalaian penyedia atau masalah tak terduga sesuai ketentuan layanan.

Catatan: Pengelolaan ditujukan untuk meminimalkan risiko suspend, tetapi kebijakan provider/infrastruktur pihak ketiga tetap berlaku. Layanan tidak menjanjikan uptime 100% atau keamanan yang mustahil ditembus.`,
    categoryHandle: "panel-pterodactyl",
    metadata: {
      ...PLACEHOLDER_METADATA,
      summary:
        "Sewa panel Pterodactyl legal di VPS Nelsen Creative untuk bot dan aplikasi.",
      service_group: "Server & Hosting",
    },
    options: [
      { title: "Masa Aktif", values: durations.map((item) => item.value) },
      { title: "Spesifikasi", values: specs.map((item) => item.value) },
    ],
    variants,
  }
}

const buildBotProduct = (version: "V1" | "V2"): ProductDef => {
  const sourceCodes = [
    {
      code: "ENC",
      value: "Encrypt",
      label: "Encrypt",
    },
    {
      code: "NOENC",
      value: "No-Encrypt",
      label: "No-Encrypt",
    },
  ]
  const updates = [
    { code: "1U", value: "Update 1 Kali" },
    { code: "2U", value: "Update 2 Kali" },
    { code: "ALL", value: "Selalu Update" },
  ]
  const handle = `bot-whatsapp-${version.toLowerCase()}`

  const variants = sourceCodes.flatMap((source) =>
    updates.map((update) => ({
      title: `${source.value} / ${update.value}`,
      sku: `BOT-${version}-${source.code}-${update.code}`,
      options: {
        SourceCode: source.value,
        "Free Update": update.value,
      },
      prices: PLACEHOLDER_PRICES,
      metadata: {
        source_code: source.value,
        free_update: update.value,
      },
    }))
  )

  const versionLabel = version === "V1" ? "pertama" : "kedua"

  return {
    title: `Bot WhatsApp ${version}`,
    handle,
    subtitle: `Script/source code bot WhatsApp ${version} dari Nelsen Creative.`,
    description: `Bot WhatsApp ${version} adalah produk digital berupa script/source code project bot WhatsApp versi ${versionLabel} yang dibuat oleh Nelsen Creative. Yang dijual adalah script/source code digital, bukan layanan hosting atau server.

Pilihan SourceCode:
- Encrypt: source code dikirim dalam bentuk terenkripsi sesuai batas teknis yang tersedia.
- No-Encrypt: source code dikirim tanpa enkripsi.

Pilihan Free Update:
- Update 1 Kali: mendapatkan 1 kali pembaruan script.
- Update 2 Kali: mendapatkan 2 kali pembaruan script.
- Selalu Update: mengikuti pembaruan script selama kebijakan update yang berlaku di Nelsen Creative. Ketentuan durasi dan cakupan mengikuti kebijakan resmi yang ditetapkan pengelola.

Produk ini tidak termasuk hosting, server, atau layanan deployment otomatis.`,
    categoryHandle: "script-bot-whatsapp",
    metadata: {
      ...PLACEHOLDER_METADATA,
      summary: `Script/source code bot WhatsApp versi ${versionLabel} dari Nelsen Creative.`,
      service_group: "Script & Source Code",
      bot_version: version,
    },
    options: [
      { title: "SourceCode", values: sourceCodes.map((item) => item.value) },
      { title: "Free Update", values: updates.map((item) => item.value) },
    ],
    variants,
  }
}

const buildSkeyProduct = (): ProductDef => {
  const credits = [1, 5, 10, 25, 50, 100]

  const variants = credits.map((credit) => ({
    title: `$${credit}`,
    sku: `SKEY-CREDIT-${credit}`,
    options: { Credit: `$${credit}` },
    prices: [
      { currency_code: "usd", amount: credit },
      { currency_code: "eur", amount: credit },
      { currency_code: "idr", amount: credit * DEV_IDR_PER_USD },
    ],
    metadata: {
      credit_nominal_usd: credit,
      sale_currency: "USD",
      usd_price_assumption: "1:1 explicit with credit nominal",
    },
  }))

  return {
    title: "SKey Credit (APIKey Gateway)",
    handle: "skey-credit-apikey-gateway",
    subtitle: "Pengisian saldo/credit platform SKey.",
    description: `SKey Credit (APIKey Gateway) adalah pengisian saldo/credit pada platform SKey milik Nelsen Creative. SKey adalah platform/APIKey Gateway untuk kebutuhan akses layanan AI dengan API yang kompatibel dengan OpenAI.

Pengguna dapat melakukan deposit credit melalui SWare atau mengisi saldo secara langsung melalui platform SKey. Produk ini bukan pembelian API key permanen; yang dibeli adalah saldo/credit SKey.

Nominal credit yang diterima ditampilkan pada pilihan Credit. Penggunaan credit mengikuti ketentuan layanan platform SKey.`,
    categoryHandle: "api-credit",
    metadata: {
      pricing_status: "placeholder",
      pricing_note:
        "USD price is explicitly 1:1 with the USD credit nominal. EUR price is a development placeholder with the same numeric value; IDR price uses an explicit development placeholder constant (17000 IDR per 1 USD credit). Final pricing policy requires owner confirmation.",
      summary:
        "Pengisian saldo/credit platform SKey dengan API kompatibel OpenAI.",
      service_group: "API & Credit",
      credit_currency: "USD",
      usd_price_assumption: "1:1 explicit with credit nominal",
      dev_idr_per_usd: DEV_IDR_PER_USD,
    },
    options: [
      { title: "Credit", values: credits.map((credit) => `$${credit}`) },
    ],
    variants,
  }
}

const TARGET_PRODUCTS: ProductDef[] = [
  buildPanelProduct(),
  buildBotProduct("V1"),
  buildBotProduct("V2"),
  buildSkeyProduct(),
]

export default async function seedDigitalCatalog({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const productService = container.resolve(Modules.PRODUCT)

  const { data: salesChannels } = await query.graph({
    entity: "sales_channel",
    fields: ["id", "name"],
  })
  const salesChannel = salesChannels[0]

  if (!salesChannel) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      "No sales channel found. Run the initial data seed first."
    )
  }

  // ---- Target categories ---------------------------------------------------

  const { data: initialCategories } = await query.graph({
    entity: "product_category",
    fields: ["id", "name", "handle", "is_active"],
  })

  for (const category of CATEGORIES) {
    const existing = initialCategories.find(
      (item) => item.handle === category.handle
    )

    if (!existing) {
      await productService.createProductCategories({
        name: category.name,
        handle: category.handle,
        description: category.description,
        is_active: true,
      })
      logger.info(`Created category "${category.name}"`)
    } else if (
      existing.name !== category.name ||
      existing.is_active === false
    ) {
      await productService.updateProductCategories(existing.id, {
        name: category.name,
        handle: category.handle,
        description: category.description,
        is_active: true,
      })
      logger.info(`Updated category "${category.name}"`)
    }
  }

  const { data: allCategories } = await query.graph({
    entity: "product_category",
    fields: ["id", "name", "handle"],
  })
  const categoryByHandle = new Map(
    allCategories.map((category) => [category.handle, category.id])
  )

  for (const handle of TARGET_CATEGORY_HANDLES) {
    if (!categoryByHandle.has(handle)) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        `Target category "${handle}" is missing after seeding.`
      )
    }
  }

  // ---- Unpublish old demo products (keep for historical orders) -----------

  const { data: initialProducts } = await query.graph({
    entity: "product",
    fields: [
      "id",
      "handle",
      "status",
      "variants.id",
      "variants.sku",
      "categories.id",
    ],
  })

  const oldDemoProducts = initialProducts.filter((product) => {
    const handle = product.handle ?? ""
    return (
      OLD_DEMO_PRODUCT_HANDLES.includes(
        handle as (typeof OLD_DEMO_PRODUCT_HANDLES)[number]
      ) || handle.startsWith(OLD_DEMO_HANDLE_PREFIX)
    )
  })

  for (const product of oldDemoProducts) {
    const isAlreadyArchived =
      product.status === ProductStatus.DRAFT &&
      (product.categories ?? []).length === 0

    if (!isAlreadyArchived) {
      await updateProductsWorkflow(container).run({
        input: {
          selector: { id: product.id },
          update: {
            status: ProductStatus.DRAFT,
            category_ids: [],
          } as never,
        },
      })
      logger.info(
        `Unpublished old demo product "${product.handle}" (${product.id}); order history preserved.`
      )
    }
  }

  // ---- Delete old demo categories after unlinking --------------------------

  const { data: oldCategories } = await query.graph({
    entity: "product_category",
    fields: ["id", "handle", "products.id"],
    filters: { handle: [...OLD_DEMO_CATEGORY_HANDLES] },
  })

  for (const category of oldCategories) {
    const productIds = (category.products ?? [])
      .map((product) => product?.id)
      .filter((id): id is string => Boolean(id))

    if (productIds.length) {
      await batchLinkProductsToCategoryWorkflow(container).run({
        input: {
          id: category.id,
          remove: productIds,
        },
      })
    }

    await deleteProductCategoriesWorkflow(container).run({
      input: [category.id],
    })
    logger.info(`Deleted old demo category "${category.handle}"`)
  }

  // ---- Target products (idempotent) ----------------------------------------

  const { data: currentProducts } = await query.graph({
    entity: "product",
    fields: ["id", "handle", "status", "variants.id", "variants.sku"],
  })
  const productByHandle = new Map(
    currentProducts.map((product) => [product.handle, product])
  )

  for (const definition of TARGET_PRODUCTS) {
    const categoryId = categoryByHandle.get(definition.categoryHandle)
    const existing = productByHandle.get(definition.handle)
    const commonFields = {
      title: definition.title,
      handle: definition.handle,
      subtitle: definition.subtitle,
      description: definition.description,
      status: ProductStatus.PUBLISHED,
      thumbnail: null,
      metadata: definition.metadata,
      category_ids: categoryId ? [categoryId] : [],
      sales_channels: [{ id: salesChannel.id }],
    }

    if (existing) {
      const existingSkus = new Set(
        (existing.variants ?? []).map((variant) => variant.sku).filter(Boolean)
      )
      const expectedSkus = definition.variants.map((variant) => variant.sku)
      const missingSkus = expectedSkus.filter((sku) => !existingSkus.has(sku))

      if (missingSkus.length) {
        throw new MedusaError(
          MedusaError.Types.INVALID_DATA,
          `Product "${definition.handle}" exists but is missing expected variants: ${missingSkus.join(", ")}. Inspect and remove the incomplete product before re-running the seed.`
        )
      }

      await updateProductsWorkflow(container).run({
        input: {
          selector: { id: existing.id },
          update: commonFields as never,
        },
      })
      logger.info(`Updated existing product "${definition.handle}"`)
      continue
    }

    await createProductsWorkflow(container).run({
      input: {
        products: [
          {
            ...commonFields,
            options: definition.options,
            variants: definition.variants.map((variant) => ({
              ...variant,
              manage_inventory: false,
              allow_backorder: true,
            })),
          },
        ] as never,
      },
    })
    logger.info(`Created product "${definition.handle}"`)
  }

  // ---- Search index catch-up ------------------------------------------------

  const search = container.resolve(Modules.SEARCH)
  const { data: allProducts } = await query.graph({
    entity: "product",
    fields: ["id"],
  })

  await search.ingest({
    name: "product.created",
    data: allProducts.map((product) => ({ id: product.id })),
  } as never)

  logger.info(
    `Digital catalog seed complete: ${TARGET_PRODUCTS.length} target products, ${CATEGORIES.length} categories, 30 variants target.`
  )
}
