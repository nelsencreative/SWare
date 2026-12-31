import { model } from "@medusajs/framework/utils"

const AgentSetting = model.define(
  { name: "AgentSetting", tableName: "agent_settings" },
  {
    id: model.id({ prefix: "agset" }).primaryKey(),
    openai_api_key: model.text().nullable(),
    base_url: model.text().nullable(),
    model: model.text().nullable(),
    system_instructions: model.text().nullable(),
    monitoring_enabled: model.boolean().default(true),
    n8n_webhook_url: model.text().nullable(),
    n8n_webhook_secret: model.text().nullable(),
    telegram_chat_id: model.text().nullable(),
    monitor_low_stock: model.boolean().default(true),
    low_stock_threshold: model.number().default(5),
    monitor_low_rating: model.boolean().default(true),
    low_rating_max: model.number().default(4),
    monitor_help_reports: model.boolean().default(true),
  }
)

export default AgentSetting
