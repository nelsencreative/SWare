import { model } from "@medusajs/framework/utils"

const CloudFileHistory = model.define(
  { name: "CloudFileHistory", tableName: "cloud_file_history" },
  {
    id: model.id({ prefix: "cfhist" }).primaryKey(),
    file_id: model.text().index(),
    action: model.text(),
    actor_id: model.text().nullable(),
    actor_name: model.text().nullable(),
    before: model.json().nullable(),
    after: model.json().nullable(),
  }
)

export default CloudFileHistory
