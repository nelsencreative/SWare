import { model } from "@medusajs/framework/utils"

const CloudFileBlockedCustomer = model
  .define(
    {
      name: "CloudFileBlockedCustomer",
      tableName: "cloud_file_blocked_customer",
    },
    {
      id: model.id({ prefix: "cfblock" }).primaryKey(),
      cloud_file_id: model.text(),
      customer_id: model.text(),
    }
  )
  .indexes([{ on: ["cloud_file_id", "customer_id"], unique: true }])

export default CloudFileBlockedCustomer
