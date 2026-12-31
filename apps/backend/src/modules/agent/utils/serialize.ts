import type {
  AgentMessageRecord,
  AgentSessionRecord,
  AgentSettingsRecord,
  AgentSkillRecord,
  MonitoringReportRecord,
} from "../service"
import {
  DEFAULT_AGENT_BASE_URL,
  DEFAULT_AGENT_INSTRUCTIONS,
  DEFAULT_AGENT_MODEL,
} from "../service"

export const serializeAgentSettings = (settings: AgentSettingsRecord) => ({
  id: settings.id,
  base_url: settings.base_url || DEFAULT_AGENT_BASE_URL,
  model: settings.model || DEFAULT_AGENT_MODEL,
  system_instructions:
    settings.system_instructions || DEFAULT_AGENT_INSTRUCTIONS,
  has_api_key: Boolean(settings.openai_api_key),
  api_key_preview: settings.openai_api_key
    ? `••••${settings.openai_api_key.slice(-4)}`
    : null,
  monitoring_enabled: Boolean(settings.monitoring_enabled),
  n8n_webhook_url: settings.n8n_webhook_url ?? "",
  has_n8n_webhook_secret: Boolean(settings.n8n_webhook_secret),
  telegram_chat_id: settings.telegram_chat_id ?? "",
  monitor_low_stock: Boolean(settings.monitor_low_stock),
  low_stock_threshold: Number(settings.low_stock_threshold ?? 5),
  monitor_low_rating: Boolean(settings.monitor_low_rating),
  low_rating_max: Number(settings.low_rating_max ?? 4),
  monitor_help_reports: Boolean(settings.monitor_help_reports),
  updated_at: settings.updated_at ?? null,
})

export const serializeAgentSkill = (skill: AgentSkillRecord) => ({
  id: skill.id,
  name: skill.name,
  file_name: `${skill.name.toUpperCase()}.md`,
  title: skill.title,
  description: skill.description ?? "",
  content: skill.content,
  sort_order: Number(skill.sort_order ?? 0),
  is_active: Boolean(skill.is_active),
  created_at: skill.created_at ?? null,
  updated_at: skill.updated_at ?? null,
})

export const serializeAgentSession = (
  session: AgentSessionRecord,
  extras: { message_count?: number; last_message?: string | null } = {}
) => ({
  id: session.id,
  title: session.title,
  message_count: extras.message_count ?? 0,
  last_message: extras.last_message ?? null,
  created_at: session.created_at ?? null,
  updated_at: session.updated_at ?? null,
})

export const serializeAgentMessage = (message: AgentMessageRecord) => ({
  id: message.id,
  session_id: message.session_id,
  role: message.role,
  content: message.content,
  skills: Array.isArray(message.skills) ? message.skills : [],
  actions: Array.isArray(message.actions) ? message.actions : [],
  created_at: message.created_at ?? null,
})

export const serializeMonitoringReport = (report: MonitoringReportRecord) => ({
  id: report.id,
  event_type: report.event_type,
  severity: report.severity,
  title: report.title,
  message: report.message,
  payload: report.payload ?? null,
  source: report.source ?? null,
  created_at: report.created_at ?? null,
})
