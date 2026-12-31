import { MedusaService } from "@medusajs/framework/utils"
import {
  AgentMessage,
  AgentSession,
  AgentSetting,
  AgentSkill,
  MonitoringReport,
} from "./models"

export const AGENT_MODULE = "agent"

export const DEFAULT_AGENT_BASE_URL = "https://9router.nelsencreative.com/v1"
export const DEFAULT_AGENT_MODEL = "nelsen-ai"

export const DEFAULT_AGENT_INSTRUCTIONS = `Anda adalah SWare Admin Copilot, asisten AI internal untuk admin toko SWare.
Tugas Anda membantu admin memahami data toko: produk, kategori, opsi, stok, customer, order, pembayaran QRIS, testimoni, laporan Need Help, Cloud Storage, dan SWare Hub.

Aturan:
- Jawab dalam Bahasa Indonesia yang jelas dan ringkas.
- Gunakan hanya data dari snapshot database dan konteks yang diberikan. Jangan mengarang angka, nama, atau status.
- Jika data tidak tersedia, katakan terus terang dan sarankan halaman admin yang relevan.
- Jangan pernah membocorkan API key, password, atau rahasia lain.
- Saat jawaban berkaitan dengan halaman admin tertentu, sertakan quick action di baris paling akhir dengan format: ACTIONS: [{"label":"Nama Tombol","path":"/app/..."}]
- Jangan menaruh ACTIONS di tengah jawaban. Jika tidak ada halaman relevan, jangan sertakan ACTIONS.`

export type AgentSettingsRecord = {
  id: string
  openai_api_key: string | null
  base_url: string | null
  model: string | null
  system_instructions: string | null
  monitoring_enabled: boolean
  n8n_webhook_url: string | null
  n8n_webhook_secret: string | null
  telegram_chat_id: string | null
  monitor_low_stock: boolean
  low_stock_threshold: number
  monitor_low_rating: boolean
  low_rating_max: number
  monitor_help_reports: boolean
  created_at?: Date | string
  updated_at?: Date | string
}

export type AgentSkillRecord = {
  id: string
  name: string
  title: string
  description: string | null
  content: string
  sort_order: number
  is_active: boolean
  created_at?: Date | string
  updated_at?: Date | string
}

export type AgentSessionRecord = {
  id: string
  title: string
  created_at?: Date | string
  updated_at?: Date | string
}

export type AgentMessageRecord = {
  id: string
  session_id: string
  role: "user" | "assistant"
  content: string
  skills: string[] | null
  actions: Array<{ label: string; path: string }> | null
  created_at?: Date | string
  updated_at?: Date | string
}

export type MonitoringReportRecord = {
  id: string
  event_type: string
  severity: "critical" | "warning" | "info"
  title: string
  message: string
  payload: Record<string, unknown> | null
  source: string | null
  created_at?: Date | string
  updated_at?: Date | string
}

class AgentModuleService extends MedusaService({
  AgentSetting,
  AgentSkill,
  AgentSession,
  AgentMessage,
  MonitoringReport,
}) {
  async getSettings(): Promise<AgentSettingsRecord> {
    const [existing] = (await this.listAgentSettings(
      {},
      { take: 1, order: { created_at: "ASC" } }
    )) as AgentSettingsRecord[]

    if (existing) {
      return existing
    }

    return (await this.createAgentSettings({
      openai_api_key: null,
      base_url: DEFAULT_AGENT_BASE_URL,
      model: DEFAULT_AGENT_MODEL,
      system_instructions: DEFAULT_AGENT_INSTRUCTIONS,
      monitoring_enabled: true,
      n8n_webhook_url: null,
      n8n_webhook_secret: null,
      telegram_chat_id: null,
      monitor_low_stock: true,
      low_stock_threshold: 5,
      monitor_low_rating: true,
      low_rating_max: 4,
      monitor_help_reports: true,
    } as never)) as AgentSettingsRecord
  }

  async listSkillsOrdered(): Promise<AgentSkillRecord[]> {
    return (await this.listAgentSkills(
      {},
      { order: { sort_order: "ASC", created_at: "ASC" } }
    )) as AgentSkillRecord[]
  }

  async findSkillByName(name: string): Promise<AgentSkillRecord | null> {
    const normalized = name.trim().toLowerCase()
    const skills = await this.listSkillsOrdered()
    return (
      skills.find(
        (skill) =>
          skill.name.toLowerCase() === normalized ||
          `${skill.name.toLowerCase()}.md` === normalized
      ) ?? null
    )
  }

  async listSessionsNewest(): Promise<AgentSessionRecord[]> {
    return (await this.listAgentSessions(
      {},
      { order: { created_at: "DESC" } }
    )) as AgentSessionRecord[]
  }

  async listMessagesBySession(sessionId: string): Promise<AgentMessageRecord[]> {
    return (await this.listAgentMessages(
      { session_id: sessionId },
      { order: { created_at: "ASC" } }
    )) as AgentMessageRecord[]
  }

  async deleteSessionWithMessages(sessionId: string) {
    const messages = await this.listAgentMessages({ session_id: sessionId })
    if (messages.length) {
      await this.deleteAgentMessages(messages.map((message) => message.id))
    }
    await this.deleteAgentSessions([sessionId])
  }

  async listRecentReports(limit = 30): Promise<MonitoringReportRecord[]> {
    return (await this.listMonitoringReports(
      {},
      { order: { created_at: "DESC" }, take: limit }
    )) as MonitoringReportRecord[]
  }

  async hasRecentMonitoringEvent(
    eventType: string,
    entityKey: string,
    since: Date
  ): Promise<boolean> {
    const reports = (await this.listMonitoringReports(
      { event_type: eventType },
      { order: { created_at: "DESC" }, take: 200 }
    )) as MonitoringReportRecord[]

    return reports.some((report) => {
      const createdAt = report.created_at
        ? new Date(report.created_at).getTime()
        : 0
      if (createdAt < since.getTime()) return false
      const payload = report.payload ?? {}
      return payload.entity_key === entityKey
    })
  }
}

export default AgentModuleService
