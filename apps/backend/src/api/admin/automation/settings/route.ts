import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { DEFAULT_AGENT_BASE_URL, DEFAULT_AGENT_MODEL } from "../../../../modules/agent/service"
import { serializeAgentSettings } from "../../../../modules/agent/utils/serialize"
import { updateAgentSettingsWorkflow } from "../../../../workflows/agent/agent-workflows"
import {
  getAgentService,
  parseBoolean,
  parseHttpUrl,
  parseOptionalText,
  readJsonBody,
} from "../../agent/utils"

const has = (body: Record<string, unknown>, key: string) =>
  Object.prototype.hasOwnProperty.call(body, key)

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const agentService = getAgentService(req)
  const settings = await agentService.getSettings()
  res.json({ settings: serializeAgentSettings(settings) })
}

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  const agentService = getAgentService(req)
  const settings = await agentService.getSettings()
  const body = readJsonBody(req)
  const changes: Record<string, unknown> = {}

  if (parseBoolean(body.clear_api_key, false)) {
    changes.openai_api_key = null
  } else if (has(body, "openai_api_key") && String(body.openai_api_key ?? "").trim()) {
    changes.openai_api_key = String(body.openai_api_key).trim()
  }

  if (has(body, "base_url")) {
    const baseUrl = parseHttpUrl(body.base_url, "Base URL")
    changes.base_url = baseUrl || DEFAULT_AGENT_BASE_URL
  }

  if (has(body, "model")) {
    const model = String(body.model ?? "").trim()
    if (model.length > 120) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Nama model maksimal 120 karakter."
      )
    }
    changes.model = model || DEFAULT_AGENT_MODEL
  }

  if (has(body, "system_instructions")) {
    const instructions = String(body.system_instructions ?? "").trim()
    if (instructions.length > 12000) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Instruksi agent maksimal 12000 karakter."
      )
    }
    changes.system_instructions = instructions || null
  }

  if (has(body, "monitoring_enabled")) {
    changes.monitoring_enabled = parseBoolean(
      body.monitoring_enabled,
      settings.monitoring_enabled
    )
  }

  if (has(body, "n8n_webhook_url")) {
    changes.n8n_webhook_url = parseHttpUrl(
      body.n8n_webhook_url,
      "n8n Webhook URL"
    )
  }

  if (parseBoolean(body.clear_n8n_webhook_secret, false)) {
    changes.n8n_webhook_secret = null
  } else if (
    has(body, "n8n_webhook_secret") &&
    String(body.n8n_webhook_secret ?? "").trim()
  ) {
    changes.n8n_webhook_secret = String(body.n8n_webhook_secret).trim()
  }

  if (has(body, "telegram_chat_id")) {
    changes.telegram_chat_id = parseOptionalText(body.telegram_chat_id)
  }

  if (has(body, "monitor_low_stock")) {
    changes.monitor_low_stock = parseBoolean(
      body.monitor_low_stock,
      settings.monitor_low_stock
    )
  }

  if (has(body, "low_stock_threshold")) {
    const threshold = Number(body.low_stock_threshold)
    if (!Number.isInteger(threshold) || threshold < 0 || threshold > 100000000) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Ambang batas stok harus bilangan bulat 0-100000000."
      )
    }
    changes.low_stock_threshold = threshold
  }

  if (has(body, "monitor_low_rating")) {
    changes.monitor_low_rating = parseBoolean(
      body.monitor_low_rating,
      settings.monitor_low_rating
    )
  }

  if (has(body, "low_rating_max")) {
    const maxRating = Number(body.low_rating_max)
    if (!Number.isInteger(maxRating) || maxRating < 1 || maxRating > 5) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Batas rating rendah harus bilangan bulat 1-5."
      )
    }
    changes.low_rating_max = maxRating
  }

  if (has(body, "monitor_help_reports")) {
    changes.monitor_help_reports = parseBoolean(
      body.monitor_help_reports,
      settings.monitor_help_reports
    )
  }

  if (!Object.keys(changes).length) {
    res.json({ settings: serializeAgentSettings(settings) })
    return
  }

  await updateAgentSettingsWorkflow(req.scope).run({
    input: { id: settings.id, changes },
  })

  const updated = await agentService.getSettings()
  res.json({ settings: serializeAgentSettings(updated) })
}
