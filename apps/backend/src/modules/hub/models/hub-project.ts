import { model } from "@medusajs/framework/utils"

const HubProject = model.define(
  { name: "HubProject", tableName: "hub_project" },
  {
    id: model.id({ prefix: "hubproj" }).primaryKey(),
    name: model.text(),
    slug: model.text().unique(),
    tagline: model.text(),
    description: model.text(),
    status: model.text(),
    platform: model.text().nullable(),
    release_label: model.text().nullable(),
    release_date: model.dateTime().nullable(),
    link_url: model.text().nullable(),
    link_name: model.text().nullable(),
    features: model.json().nullable(),
    sort_order: model.number().default(0),
    is_active: model.boolean().default(true),
    icon_storage_key: model.text().nullable(),
    icon_file_name: model.text().nullable(),
    icon_mime_type: model.text().nullable(),
    archived_at: model.dateTime().nullable(),
  }
)

export default HubProject
