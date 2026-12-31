import { model } from "@medusajs/framework/utils"

const CloudFile = model.define(
  { name: "CloudFile", tableName: "cloud_file" },
  {
    id: model.id({ prefix: "cloudfile" }).primaryKey(),
    name: model.text(),
    name_file: model.text(),
    version: model.text(),
    size: model.number(),
    format: model.text(),
    mime_type: model.text(),
    storage_key: model.text(),
    upload_at: model.dateTime(),
    is_active: model.boolean().default(true),
    archived_at: model.dateTime().nullable(),
  }
)

export default CloudFile
