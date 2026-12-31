import { model } from "@medusajs/framework/utils"

const CloudFileProductOption = model
  .define(
    { name: "CloudFileProductOption", tableName: "cloud_file_product_option" },
    {
      id: model.id({ prefix: "cfopt" }).primaryKey(),
      cloud_file_id: model.text(),
      product_id: model.text(),
      option_id: model.text(),
      option_value_id: model.text(),
    }
  )
  .indexes([
    { on: ["cloud_file_id", "option_value_id"], unique: true },
    { on: ["cloud_file_id", "product_id"] },
  ])

export default CloudFileProductOption
