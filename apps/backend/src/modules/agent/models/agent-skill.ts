import { model } from "@medusajs/framework/utils"

const AgentSkill = model.define(
  { name: "AgentSkill", tableName: "agent_skill" },
  {
    id: model.id({ prefix: "agskl" }).primaryKey(),
    name: model.text().unique(),
    title: model.text(),
    description: model.text().nullable(),
    content: model.text(),
    sort_order: model.number().default(0),
    is_active: model.boolean().default(true),
  }
)

export default AgentSkill
