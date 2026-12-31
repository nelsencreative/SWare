import { model } from "@medusajs/framework/utils"

const HelpReport = model.define(
  { name: "HelpReport", tableName: "help_report" },
  {
    id: model.id({ prefix: "helprp" }).primaryKey(),
    customer_id: model.text().nullable(),
    order_id: model.text().nullable(),
    customer_name: model.text(),
    message: model.text(),
    source: model.text().nullable(),
    status: model.enum(["pending", "confirmed", "completed"]).default("pending"),
  }
)

export default HelpReport
