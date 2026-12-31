import { adminFeedbackFetch } from "./feedback-api"

export type RevenuePoint = { label: string; date: string; revenue: number }
export type RevenueSeries = { label: string; total: number; points: RevenuePoint[] }

export type OverviewAnalytics = {
  generated_at: string
  currency_code: string
  revenue: {
    weekly: RevenueSeries
    monthly: RevenueSeries
    yearly: RevenueSeries
    all_time: number
  }
  metrics: {
    active_users: number
    total_customers: number
    total_orders: number
    paid_orders: number
    products_total: number
    products_available: number
    products_out_of_stock: number
    products_low_stock: number
    pending_qris: number
    pending_help_reports: number
    total_help_reports: number
    pending_testimonials: number
    total_testimonials: number
  }
  top_products: Array<{
    product_id: string
    title: string
    quantity: number
    revenue: number
  }>
  recent_orders: Array<{
    id: string
    display_id: string
    total: number
    currency_code: string
    status: string
    customer_name: string
    created_at: string
  }>
  recent_help_reports: Array<{
    id: string
    customer_name: string
    message: string
    status: string
    created_at: string
  }>
  recent_testimonials: Array<{
    id: string
    customer_name: string
    rating: number
    message: string
    has_reply: boolean
    created_at: string
  }>
  low_stock_items: Array<{
    product_id: string
    product_title: string
    variant_id: string
    variant_title: string
    available: number
    is_out: boolean
  }>
}

export type AgentQuickAction = { label: string; path: string }

export type AgentSession = {
  id: string
  title: string
  message_count: number
  last_message: string | null
  created_at: string | null
  updated_at: string | null
}

export type AgentMessage = {
  id: string
  session_id: string
  role: "user" | "assistant"
  content: string
  skills: string[]
  actions: AgentQuickAction[]
  created_at: string | null
}

export type MonitoringReport = {
  id: string
  event_type: string
  severity: "critical" | "warning" | "info"
  title: string
  message: string
  payload: Record<string, unknown> | null
  source: string | null
  created_at: string | null
}

export type AgentSettings = {
  id: string
  base_url: string
  model: string
  system_instructions: string
  has_api_key: boolean
  api_key_preview: string | null
  monitoring_enabled: boolean
  n8n_webhook_url: string
  has_n8n_webhook_secret: boolean
  telegram_chat_id: string
  monitor_low_stock: boolean
  low_stock_threshold: number
  monitor_low_rating: boolean
  low_rating_max: number
  monitor_help_reports: boolean
  updated_at: string | null
}

export type AgentSkill = {
  id: string
  name: string
  file_name: string
  title: string
  description: string
  content: string
  sort_order: number
  is_active: boolean
  created_at?: string | null
  updated_at?: string | null
}

export const getOverviewAnalytics = async () => {
  const data = await adminFeedbackFetch<{ analytics: OverviewAnalytics }>(
    "/admin/overview/analytics"
  )
  return data.analytics
}

export const listMonitoringReports = async (limit = 20) => {
  const data = await adminFeedbackFetch<{ reports: MonitoringReport[] }>(
    `/admin/overview/monitoring?limit=${limit}`
  )
  return data.reports ?? []
}

export const triggerMonitoringTest = async () => {
  return adminFeedbackFetch<{
    report: MonitoringReport | null
    webhook_sent: boolean
    webhook_error: string | null
    skipped: boolean
    reason: string | null
  }>("/admin/overview/monitoring/test", { method: "POST", body: "{}" })
}

export const scanMonitoring = async () => {
  return adminFeedbackFetch<{ created: number; skipped: number; events: number }>(
    "/admin/overview/monitoring/scan",
    { method: "POST", body: "{}" }
  )
}

export const listAgentSessions = async () => {
  const data = await adminFeedbackFetch<{ sessions: AgentSession[] }>(
    "/admin/agent/sessions"
  )
  return data.sessions ?? []
}

export const createAgentSession = async (title?: string) => {
  const data = await adminFeedbackFetch<{ session: AgentSession }>(
    "/admin/agent/sessions",
    {
      method: "POST",
      body: JSON.stringify({ title }),
    }
  )
  return data.session
}

export const deleteAgentSession = async (id: string) => {
  await adminFeedbackFetch(`/admin/agent/sessions/${id}`, {
    method: "DELETE",
  })
}

export const listAgentMessages = async (sessionId: string) => {
  const data = await adminFeedbackFetch<{ messages: AgentMessage[] }>(
    `/admin/agent/sessions/${sessionId}/messages`
  )
  return data.messages ?? []
}

export const sendAgentMessage = async (sessionId: string, content: string) => {
  return adminFeedbackFetch<{
    user_message: AgentMessage
    assistant_message: AgentMessage
  }>(`/admin/agent/sessions/${sessionId}/messages`, {
    method: "POST",
    body: JSON.stringify({ content }),
  })
}

export const getAgentSettings = async () => {
  const data = await adminFeedbackFetch<{ settings: AgentSettings }>(
    "/admin/automation/settings"
  )
  return data.settings
}

export const updateAgentSettings = async (
  changes: Record<string, unknown>
) => {
  const data = await adminFeedbackFetch<{ settings: AgentSettings }>(
    "/admin/automation/settings",
    {
      method: "POST",
      body: JSON.stringify(changes),
    }
  )
  return data.settings
}

export const listAgentSkills = async () => {
  const data = await adminFeedbackFetch<{ skills: AgentSkill[] }>(
    "/admin/automation/skills"
  )
  return data.skills ?? []
}

export const createAgentSkill = async (input: {
  name: string
  title: string
  description?: string
  content: string
  is_active?: boolean
}) => {
  const data = await adminFeedbackFetch<{ skill: AgentSkill }>(
    "/admin/automation/skills",
    {
      method: "POST",
      body: JSON.stringify(input),
    }
  )
  return data.skill
}

export const updateAgentSkill = async (
  id: string,
  input: {
    name?: string
    title?: string
    description?: string
    content?: string
    is_active?: boolean
  }
) => {
  const data = await adminFeedbackFetch<{ skill: AgentSkill }>(
    `/admin/automation/skills/${id}`,
    {
      method: "POST",
      body: JSON.stringify(input),
    }
  )
  return data.skill
}

export const deleteAgentSkill = async (id: string) => {
  await adminFeedbackFetch(`/admin/automation/skills/${id}`, {
    method: "DELETE",
  })
}

export const formatCurrencyValue = (
  amount: number,
  currencyCode: string
): string => {
  const numeric = Number.isFinite(amount) ? amount : 0
  try {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: currencyCode.toUpperCase(),
      maximumFractionDigits: currencyCode.toLowerCase() === "idr" ? 0 : 2,
    }).format(numeric)
  } catch {
    return `${currencyCode.toUpperCase()} ${numeric.toLocaleString("id-ID")}`
  }
}

export const formatCompactCurrency = (
  amount: number,
  currencyCode: string
): string => {
  const numeric = Number.isFinite(amount) ? amount : 0
  const currency = currencyCode.toUpperCase()
  if (currency === "IDR") {
    if (Math.abs(numeric) >= 1_000_000_000) {
      return `Rp${(numeric / 1_000_000_000).toFixed(1).replace(".", ",")} M`
    }
    if (Math.abs(numeric) >= 1_000_000) {
      return `Rp${(numeric / 1_000_000).toFixed(1).replace(".", ",")} jt`
    }
    if (Math.abs(numeric) >= 1_000) {
      return `Rp${(numeric / 1_000).toFixed(0)} rb`
    }
    return `Rp${numeric.toLocaleString("id-ID")}`
  }
  return `${currency} ${numeric.toLocaleString("id-ID", {
    maximumFractionDigits: 2,
  })}`
}

export const formatAgentDate = (value?: string | null): string => {
  if (!value) return "-"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "-"
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date)
}

export const severityLabel = (severity: MonitoringReport["severity"]) => {
  if (severity === "critical") return "Kritis"
  if (severity === "warning") return "Waspada"
  return "Info"
}
