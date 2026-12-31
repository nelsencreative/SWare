import { model } from "@medusajs/framework/utils"

const HubProjectImage = model.define(
  { name: "HubProjectImage", tableName: "hub_project_image" },
  {
    id: model.id({ prefix: "hubimg" }).primaryKey(),
    project_id: model.text().index(),
    storage_key: model.text(),
    file_name: model.text(),
    mime_type: model.text(),
    size: model.number(),
    sort_order: model.number().default(0),
  }
)

export default HubProjectImage
