import { model } from "@medusajs/framework/utils"

const AgentMessage = model.define(
  { name: "AgentMessage", tableName: "agent_message" },
  {
    id: model.id({ prefix: "agmsg" }).primaryKey(),
    session_id: model.text().index(),
    role: model.enum(["user", "assistant"]),
    content: model.text(),
    skills: model.json().nullable(),
    actions: model.json().nullable(),
  }
)

export default AgentMessage
