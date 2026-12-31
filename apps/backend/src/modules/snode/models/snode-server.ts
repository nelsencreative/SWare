import { model } from "@medusajs/framework/utils"

const SNodeServer = model.define(
  { name: "SNodeServer", tableName: "snode_server" },
  {
    id: model.id({ prefix: "snserv" }).primaryKey(),
    snode_server_id: model.number().unique(),
    name: model.text(),
    owner_id: model.number().nullable(),
    owner_name: model.text().nullable(),
    owner_email: model.text().nullable(),
    node_id: model.number().nullable(),
    node_name: model.text().nullable(),
    preset_id: model.text().nullable(),
    preset_name: model.text().nullable(),
    expires_at: model.dateTime().nullable(),
    expiry_days: model.number().nullable(),
    expired_suspended_at: model.dateTime().nullable(),
    created_by: model.text().nullable(),
  }
)

export default SNodeServer
