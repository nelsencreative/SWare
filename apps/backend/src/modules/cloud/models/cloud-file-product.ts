import { model } from "@medusajs/framework/utils"

const CloudFileProduct = model
  .define(
    { name: "CloudFileProduct", tableName: "cloud_file_product" },
    {
      id: model.id({ prefix: "cfprod" }).primaryKey(),
      cloud_file_id: model.text(),
      product_id: model.text(),
    }
  )
  .indexes([{ on: ["cloud_file_id", "product_id"], unique: true }])

export default CloudFileProduct
