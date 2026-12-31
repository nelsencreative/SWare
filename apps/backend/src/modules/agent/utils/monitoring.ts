import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import AgentModuleService, {
  AGENT_MODULE,
  type AgentSettingsRecord,
} from "../service"
import type {
  HelpReportRecord,
  TestimonialRecord,
} from "../../feedback/service"
import { createMonitoringReportWorkflow } from "../../../workflows/agent/agent-workflows"
import { callOpenAICompatible, getAgentConfig } from "./openai"


export type MonitoringSeverity = "critical" | "warning" | "info"

export type MonitoringAction = {
  label: string
  path: string
}

export type MonitoringEventInput = {
  event_type: string
  severity: MonitoringSeverity
  title: string
  summary: string
  payload: Record<string, unknown>
  action?: MonitoringAction
  entity_key?: string
  force?: boolean
}

type MonitoringDeps = {
  agentService: AgentModuleService
  logger: { warn: (message: string) => void; error: (message: string) => void }
  settings: AgentSettingsRecord
}

const EMOJI_PATTERN =
  /[\p{Extended_Pictographic}\u{FE0F}\u{200D}\u{20E3}]/gu

export const stripEmojis = (value: string) =>
  value.replace(EMOJI_PATTERN, "").replace(/[ \t]+\n/g, "\n").trim()

const severityLabel = (severity: MonitoringSeverity) => {
  if (severity === "critical") return "KRITIS"
  if (severity === "warning") return "WASPADA"
  return "INFO"
}

const resolveDeps = async (container: MedusaContainer): Promise<MonitoringDeps> => {
  const agentService = container.resolve<AgentModuleService>(AGENT_MODULE)
  const logger = container.resolve<{
    warn: (message: string) => void
    error: (message: string) => void
  }>(ContainerRegistrationKeys.LOGGER)
  const settings = await agentService.getSettings()
  return { agentService, logger, settings }
}

const eventDisabled = (settings: AgentSettingsRecord, eventType: string) => {
  if (!settings.monitoring_enabled) return true
  if (
    (eventType === "product.out_of_stock" || eventType === "product.low_stock") &&
    !settings.monitor_low_stock
  ) {
    return true
  }
  if (eventType === "testimonial.low_rating" && !settings.monitor_low_rating) {
    return true
  }
  if (
    eventType === "help_report.created" &&
    !settings.monitor_help_reports
  ) {
    return true
  }
  return false
}

const fallbackMessage = (input: MonitoringEventInput) => {
  const label = severityLabel(input.severity)
  const lines = [
    `*${label}: ${stripEmojis(input.title)}*`,
    stripEmojis(input.summary),
  ]
  const details = input.payload?.details
  if (Array.isArray(details) && details.length) {
    lines.push("")
    for (const detail of details) {
      lines.push(`- ${stripEmojis(String(detail))}`)
    }
  }
  lines.push("")
  lines.push("_SWare Smart Monitoring_")
  return stripEmojis(lines.join("\n"))
}

const generateMonitoringMessage = async (
  settings: AgentSettingsRecord,
  input: MonitoringEventInput,
  logger: MonitoringDeps["logger"]
): Promise<string> => {
  const config = getAgentConfig(settings)
  if (!config.apiKey) {
    return fallbackMessage(input)
  }

  try {
    const content = await callOpenAICompatible(
      settings,
      [
        {
          role: "system",
          content: `Anda adalah SWare Monitoring Agent yang mengirim laporan otomatis ke admin toko.
Aturan wajib:
- Tulis dalam Bahasa Indonesia, singkat, jelas, maksimal 10 baris.
- DILARANG memakai emoji dalam bentuk apa pun.
- Gunakan format Markdown Telegram lama: *teks tebal*, _miring_, \`kode\`, bullet dengan "- ".
- Jangan memakai tabel.
- Gunakan hanya fakta dari data event yang diberikan. Jangan mengarang angka atau nama.
- Awali dengan satu baris tebal berisi status dan judul laporan.
- Akhiri dengan baris: _SWare Smart Monitoring_`,
        },
        {
          role: "user",
          content: JSON.stringify({
            event_type: input.event_type,
            severity: input.severity,
            title: input.title,
            summary: input.summary,
            data: input.payload,
          }),
        },
      ],
      { temperature: 0.2, maxTokens: 350, timeoutMs: 20000 }
    )
    const cleaned = stripEmojis(content)
    return cleaned || fallbackMessage(input)
  } catch (error) {
    logger.warn(
      `Monitoring AI generation failed, using fallback: ${
        error instanceof Error ? error.message : String(error)
      }`
    )
    return fallbackMessage(input)
  }
}

const postToN8n = async (
  settings: AgentSettingsRecord,
  report: {
    id: string
    event_type: string
    severity: MonitoringSeverity
    title: string
    message: string
    payload: Record<string, unknown>
    created_at?: Date | string
  },
  logger: MonitoringDeps["logger"]
): Promise<{ sent: boolean; error: string | null }> => {
  const url = (settings.n8n_webhook_url ?? "").trim()
  if (!url) {
    return { sent: false, error: null }
  }

  const action = (report.payload?.action ?? null) as
    | { label?: string; path?: string }
    | null
  const adminBase = (
    process.env.SWARE_ADMIN_URL ||
    process.env.ADMIN_URL ||
    "http://lvh.me:9000"
  ).replace(/\/+$/, "")
  const actionPath =
    typeof action?.path === "string" && action.path.startsWith("/app")
      ? action.path
      : null
  const actionLabel =
    typeof action?.label === "string" && action.label.trim()
      ? action.label.trim()
      : null
  const actionUrl = actionPath ? `${adminBase}${actionPath}` : null

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 8000)
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(settings.n8n_webhook_secret
          ? { "X-SWare-Secret": settings.n8n_webhook_secret }
          : {}),
      },
      body: JSON.stringify({
        source: "monitoring",
        id: report.id,
        event: report.event_type,
        severity: report.severity,
        title: report.title,
        message: report.message,
        telegram_text: report.message,
        parse_mode: "Markdown",
        chat_id: settings.telegram_chat_id || null,
        action_path: actionPath,
        action_label: actionLabel,
        action_url: actionUrl,
        data: report.payload,
        created_at: report.created_at ?? new Date().toISOString(),
      }),
      signal: controller.signal,
    })
    if (!response.ok) {
      const text = await response.text().catch(() => "")
      throw new MedusaError(
        MedusaError.Types.UNEXPECTED_STATE,
        `n8n webhook HTTP ${response.status}: ${text.slice(0, 160)}`
      )
    }
    return { sent: true, error: null }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    logger.warn(`Monitoring n8n webhook failed: ${message}`)
    return { sent: false, error: message }
  } finally {
    clearTimeout(timer)
  }
}

export const dispatchMonitoringEvent = async (
  container: MedusaContainer,
  input: MonitoringEventInput,
  options: { force?: boolean } = {}
): Promise<{
  report: Record<string, unknown> | null
  webhook_sent: boolean
  webhook_error: string | null
  skipped: boolean
  reason: string | null
}> => {
  const { agentService, logger, settings } = await resolveDeps(container)
    const force = options.force || input.force

    if (!force && eventDisabled(settings, input.event_type)) {
      return {
        report: null,
        webhook_sent: false,
        webhook_error: null,
        skipped: true,
        reason: "monitoring_disabled",
      }
    }

    const dedupeKey =
      input.entity_key ?? String(input.payload?.entity_key ?? "") ?? ""

    if (
      !force &&
      dedupeKey &&
      (input.event_type.startsWith("product.") ||
        input.event_type.startsWith("monitoring."))
    ) {
      const since = new Date(Date.now() - 6 * 60 * 60 * 1000)
      const recent = await agentService.hasRecentMonitoringEvent(
        input.event_type,
        dedupeKey,
        since
      )
      if (recent) {
        return {
          report: null,
          webhook_sent: false,
          webhook_error: null,
          skipped: true,
          reason: "deduped",
        }
      }
    }

    const message = await generateMonitoringMessage(settings, input, logger)
    const payload = {
      ...input.payload,
      ...(input.action ? { action: input.action } : {}),
      ...(dedupeKey ? { entity_key: dedupeKey } : {}),
    }

    const { result } = await createMonitoringReportWorkflow(container).run({
      input: {
        event_type: input.event_type,
        severity: input.severity,
        title: stripEmojis(input.title),
        message,
        payload,
        source: "agent",
      },
    })

    const created = result as unknown as {
      id: string
      event_type: string
      severity: MonitoringSeverity
      title: string
      message: string
      payload: Record<string, unknown>
      created_at?: Date | string
    }

    const webhook = await postToN8n(settings, created, logger)

    return {
      report: created as unknown as Record<string, unknown>,
      webhook_sent: webhook.sent,
      webhook_error: webhook.error,
      skipped: false,
      reason: null,
    }
}

export const maybeDispatchLowRatingTestimonial = async (
  container: MedusaContainer,
  testimonial: TestimonialRecord
) => {
  try {
    const agentService = container.resolve<AgentModuleService>(AGENT_MODULE)
    const settings = await agentService.getSettings()
    const rating = Number(testimonial.rating)
    const maxRating = Number(settings.low_rating_max ?? 4)
    if (!Number.isFinite(rating) || rating > maxRating) return null

    const severity: MonitoringSeverity = rating <= 2 ? "critical" : "warning"
    const summary = `Customer ${testimonial.customer_name} memberi rating ${rating}/5 untuk order ${testimonial.order_id}. Pesan: "${testimonial.message}". Balasan admin belum diberikan.`

    return dispatchMonitoringEvent(container, {
      event_type: "testimonial.low_rating",
      severity,
      title: `Testimoni bintang ${rating} dari ${testimonial.customer_name}`,
      summary,
      action: { label: "Buka Testimoni", path: "/app/testimoni" },
      entity_key: `testimonial:${testimonial.id}`,
      payload: {
        entity_key: `testimonial:${testimonial.id}`,
        testimonial_id: testimonial.id,
        order_id: testimonial.order_id,
        customer_name: testimonial.customer_name,
        rating,
        message: testimonial.message,
        details: [
          `Order: ${testimonial.order_id}`,
          `Rating: ${rating}/5`,
          `Pesan: ${testimonial.message}`,
        ],
      },
    })
  } catch {
    return null
  }
}

export const maybeDispatchHelpReport = async (
  container: MedusaContainer,
  report: HelpReportRecord
) => {
  try {
    const summary = `Laporan baru dari ${report.customer_name}${report.order_id ? ` untuk order ${report.order_id}` : ""}. Sumber: ${report.source || "other"}. Pesan: "${report.message}". Status saat ini: ${report.status}.`

    return dispatchMonitoringEvent(container, {
      event_type: "help_report.created",
      severity: "warning",
      title: `Need Help dari ${report.customer_name}`,
      summary,
      action: { label: "Buka Report", path: "/app/reports" },
      entity_key: `help_report:${report.id}`,
      payload: {
        entity_key: `help_report:${report.id}`,
        report_id: report.id,
        order_id: report.order_id ?? null,
        customer_name: report.customer_name,
        message: report.message,
        source: report.source ?? null,
        status: report.status,
        details: [
          report.order_id ? `Order: ${report.order_id}` : "Tanpa order",
          `Pesan: ${report.message}`,
        ],
      },
    })
  } catch {
    return null
  }
}

export const scanStockMonitoring = async (
  container: MedusaContainer
): Promise<{ created: number; skipped: number; events: number }> => {
  const agentService = container.resolve<AgentModuleService>(AGENT_MODULE)
  const settings = await agentService.getSettings()
  if (!settings.monitoring_enabled || !settings.monitor_low_stock) {
    return { created: 0, skipped: 0, events: 0 }
  }

  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "product",
    fields: [
      "id",
      "title",
      "handle",
      "status",
      "variants.id",
      "variants.title",
      "variants.manage_inventory",
      "variants.inventory_items.inventory.location_levels.available_quantity",
    ],
    pagination: { take: 300, skip: 0 },
  } as never)

  const threshold = Math.max(0, Number(settings.low_stock_threshold ?? 5))
  let created = 0
  let skipped = 0
  let events = 0

  for (const raw of (data ?? []) as Array<Record<string, unknown>>) {
    const variants = (raw.variants ?? []) as Array<Record<string, unknown>>
    if (!variants.length) continue

    let total = 0
    let unlimited = false
    for (const variant of variants) {
      if (variant.manage_inventory === false) {
        unlimited = true
        break
      }
      const items = (variant.inventory_items ?? []) as Array<{
        inventory?: {
          location_levels?: Array<{ available_quantity?: number | null }>
        } | null
      }>
      let variantAvailable = 0
      for (const item of items) {
        for (const level of item?.inventory?.location_levels ?? []) {
          variantAvailable += Number(level?.available_quantity ?? 0)
        }
      }
      total += Math.max(0, variantAvailable)
    }
    if (unlimited) continue
    total = Math.max(0, total)

    if (total > threshold) continue
    if (raw.status !== "published") continue

    const isOut = total <= 0
    const title = String(raw.title ?? raw.handle ?? raw.id)
    events += 1
    const result = await dispatchMonitoringEvent(container, {
      event_type: isOut ? "product.out_of_stock" : "product.low_stock",
      severity: isOut ? "critical" : "warning",
      title: isOut
        ? `Stok habis: ${title}`
        : `Stok menipis: ${title} (${total})`,
      summary: isOut
        ? `Produk ${title} memiliki total stok 0 dan tidak dapat dibeli sampai stok diisi ulang.`
        : `Produk ${title} memiliki total stok ${total}, di bawah ambang batas ${threshold}. Segera lakukan restock.`,
      action: {
        label: "Buka Produk",
        path: `/app/products/${raw.id}`,
      },
      entity_key: `product:${raw.id}`,
      payload: {
        entity_key: `product:${raw.id}`,
        product_id: raw.id,
        product_title: title,
        available: total,
        threshold,
        details: [
          `Produk: ${title}`,
          `Stok tersedia: ${total}`,
          `Ambang batas: ${threshold}`,
        ],
      },
    })

    if (result?.skipped) skipped += 1
    else if (result?.report) created += 1
  }

  return { created, skipped, events }
}
