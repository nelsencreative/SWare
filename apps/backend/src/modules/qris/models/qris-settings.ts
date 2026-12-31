import { model } from "@medusajs/framework/utils"

const QrisSettings = model.define(
  { name: "QrisSettings", tableName: "qris_settings" },
  {
    id: model.text().primaryKey(),
    payment_timeout_minutes: model.number().default(30),
    default_qris_payload: model.text(),
  }
)

export default QrisSettings
