import { model } from "@medusajs/framework/utils"

const QuickReply = model.define(
  { name: "QuickReply", tableName: "quick_reply" },
  {
    id: model.id({ prefix: "qreply" }).primaryKey(),
    kind: model.text().index(),
    title: model.text(),
    content: model.text(),
    sort_order: model.number().default(0),
  }
)

export default QuickReply
