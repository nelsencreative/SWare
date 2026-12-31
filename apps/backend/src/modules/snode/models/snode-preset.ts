import { model } from "@medusajs/framework/utils"

const SNodePreset = model.define(
  { name: "SNodePreset", tableName: "snode_preset" },
  {
    id: model.id({ prefix: "snpre" }).primaryKey(),
    name: model.text().unique(),
    description: model.text().nullable(),
    memory: model.number(),
    cpu: model.number(),
    disk: model.number(),
    swap: model.number().default(0),
    io: model.number().default(500),
    threads: model.text().nullable(),
    allocation_limit: model.number().default(1),
    backup_limit: model.number().default(0),
    database_limit: model.number().default(0),
  }
)

export default SNodePreset
