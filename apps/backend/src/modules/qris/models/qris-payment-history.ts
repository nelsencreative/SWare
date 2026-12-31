import { model } from "@medusajs/framework/utils"

const QrisPaymentHistory = model.define(
  { name: "QrisPaymentHistory", tableName: "qris_payment_history" },
  {
    id: model.id({ prefix: "qrishop" }).primaryKey(),
    payment_id: model.text().index(),
    previous_status: model.text().nullable(),
    new_status: model.text(),
    actor: model.enum(["admin", "system", "customer"]).default("system"),
    actor_id: model.text().nullable(),
    reason: model.text().nullable(),
  }
)

export default QrisPaymentHistory
