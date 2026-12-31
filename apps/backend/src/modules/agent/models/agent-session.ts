import { model } from "@medusajs/framework/utils"

const AgentSession = model.define(
  { name: "AgentSession", tableName: "agent_session" },
  {
    id: model.id({ prefix: "agses" }).primaryKey(),
    title: model.text(),
  }
)

export default AgentSession
