import type { MedusaContainer } from "@medusajs/framework/types"
import AgentModuleService, {
  AGENT_MODULE,
  DEFAULT_AGENT_INSTRUCTIONS,
} from "../service"
import { ADMIN_PATHS } from "./admin-paths"
import { buildAdminDatabaseContext } from "./context"
import { getAgentConfig, getAgentEndpoint } from "./openai"

type CompactProduct = {
  id?: string
  title?: string | null
  handle?: string | null
  status?: string | null
  variants?: Array<{ stock?: number | null }>
}

type ProductSummaryItem = {
  id: string
  title: string
  status: string
  status_label: string
  is_on: boolean
  stock: number | null
  stock_label: string
}

const ADMIN_URL_FALLBACK = "http://lvh.me:9000"

const formatMoney = (amount: unknown, currency: string) => {
  const value = Number(amount)
  const safeValue = Number.isFinite(value) ? value : 0
  const safeCurrency = (currency || "idr").toUpperCase()
  try {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: safeCurrency,
      maximumFractionDigits: 0,
    }).format(safeValue)
  } catch {
    return `${safeCurrency} ${Math.round(safeValue).toLocaleString("id-ID")}`
  }
}

const productStock = (product: CompactProduct): number | null => {
  const stocks = (product.variants ?? []).map((variant) => variant.stock ?? null)
  if (!stocks.length) return 0
  if (stocks.some((stock) => stock === null)) return null
  let total = 0
  for (const stock of stocks) {
    total += Number(stock ?? 0)
  }
  return total
}

export const buildTelegramSnapshot = async (container: MedusaContainer) => {
  const agentService = container.resolve<AgentModuleService>(AGENT_MODULE)
  const [settings, skills, context] = await Promise.all([
    agentService.getSettings(),
    agentService.listSkillsOrdered(),
    buildAdminDatabaseContext(container),
  ])

  const dashboard = JSON.parse(context.json) as {
    analytics: {
      currency_code?: string
      metrics?: { products_total?: number }
      top_products?: Array<{
        product_id?: string
        title?: string
        quantity?: number
        revenue?: number
      }>
    }
    products?: CompactProduct[]
  }

  const currency = dashboard.analytics?.currency_code || "idr"
  const products = dashboard.products ?? []
  const productItems: ProductSummaryItem[] = products
    .map((product) => {
      const status = String(product.status ?? "draft").toLowerCase()
      const isOn = status === "published"
      const stock = productStock(product)
      const title = String(product.title ?? product.handle ?? product.id ?? "-")
      return {
        id: String(product.id ?? ""),
        title,
        status,
        status_label: isOn ? "ON" : `OFF (${status})`,
        is_on: isOn,
        stock,
        stock_label: stock === null ? "tak terbatas" : String(stock),
      }
    })
    .sort((a, b) => {
      if (a.is_on !== b.is_on) return a.is_on ? -1 : 1
      return a.title.localeCompare(b.title, "id")
    })

  const total = productItems.length
  const onCount = productItems.filter((item) => item.is_on).length
  const offCount = total - onCount
  const topProducts = (dashboard.analytics?.top_products ?? []).slice(0, 3)

  const productLines = productItems.length
    ? productItems.map(
        (item, index) =>
          `${index + 1}. [${item.status_label}] ${item.title} - stok: ${item.stock_label}`
      )
    : ["Belum ada produk."]
  const topLines = topProducts.length
    ? topProducts.map(
        (item, index) =>
          `${index + 1}. ${item.title || "Produk"} - ${Number(item.quantity ?? 0)} terjual - ${formatMoney(item.revenue, currency)}`
      )
    : ["Belum ada data penjualan."]

  const productReport = [
    "DATA PRODUK SWARE",
    `Total produk: ${total}`,
    `ON: ${onCount}`,
    `OFF: ${offCount}`,
    "",
    "DAFTAR PRODUK",
    ...productLines,
    "",
    "TOP 3 PRODUK TERLARIS (OVERVIEW)",
    ...topLines,
  ].join("\n")

  const config = getAgentConfig(settings)
  const adminUrl = (
    process.env.SWARE_ADMIN_URL ||
    process.env.ADMIN_URL ||
    ADMIN_URL_FALLBACK
  ).replace(/\/+$/, "")

  const snapshot = {
    source: "sync",
    generated_at: new Date().toISOString(),
    admin_chat_id: settings.telegram_chat_id || null,
    admin_url: adminUrl,
    system_instructions:
      (settings.system_instructions ?? "").trim() || DEFAULT_AGENT_INSTRUCTIONS,
    admin_paths: ADMIN_PATHS,
    skills: skills
      .filter((skill) => skill.is_active)
      .map((skill) => ({
        name: skill.name,
        title: skill.title,
        description: skill.description ?? "",
        content: skill.content,
      })),
    ai_endpoint: getAgentEndpoint(settings),
    ai_model: config.model,
    product_summary: {
      total,
      on_count: onCount,
      off_count: offCount,
      products: productItems,
      top_products: topProducts,
      report_text: productReport,
    },
    dashboard,
  }

  return { snapshot, settings }
}

export const resolveTelegramSyncUrl = (
  webhookUrl: string | null | undefined
): string | null => {
  const override = (process.env.SWARE_N8N_SYNC_URL ?? "").trim()
  if (override) return override
  const base = (webhookUrl ?? "").trim()
  if (!base) return null
  try {
    return new URL("/webhook/sware", base).toString()
  } catch {
    return null
  }
}

export const syncTelegramSnapshot = async (container: MedusaContainer) => {
  const { snapshot, settings } = await buildTelegramSnapshot(container)
  const url = resolveTelegramSyncUrl(settings.n8n_webhook_url)
  if (!url) {
    return {
      sent: false,
      skipped: true,
      error: null as string | null,
      products: snapshot.product_summary.total,
      products_on: snapshot.product_summary.on_count,
      products_off: snapshot.product_summary.off_count,
    }
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 20000)
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(settings.n8n_webhook_secret
          ? { "X-SWare-Secret": settings.n8n_webhook_secret }
          : {}),
      },
      body: JSON.stringify(snapshot),
      signal: controller.signal,
    })
    const text = await response.text().catch(() => "")
    if (!response.ok) {
      return {
        sent: false,
        skipped: false,
        error: `n8n sync HTTP ${response.status}: ${text.slice(0, 200)}`,
        products: snapshot.product_summary.total,
        products_on: snapshot.product_summary.on_count,
        products_off: snapshot.product_summary.off_count,
      }
    }
    return {
      sent: true,
      skipped: false,
      error: null as string | null,
      products: snapshot.product_summary.total,
      products_on: snapshot.product_summary.on_count,
      products_off: snapshot.product_summary.off_count,
      bytes: Buffer.byteLength(JSON.stringify(snapshot)),
    }
  } catch (error) {
    const message =
      error instanceof DOMException && error.name === "AbortError"
        ? "Permintaan sinkronisasi snapshot timeout."
        : error instanceof Error
          ? error.message
          : String(error)
    return {
      sent: false,
      skipped: false,
      error: message,
      products: snapshot.product_summary.total,
      products_on: snapshot.product_summary.on_count,
      products_off: snapshot.product_summary.off_count,
    }
  } finally {
    clearTimeout(timer)
  }
}
