import { model } from "@medusajs/framework/utils"

const Testimonial = model.define(
  { name: "Testimonial", tableName: "testimonial" },
  {
    id: model.id({ prefix: "feedbk" }).primaryKey(),
    order_id: model.text().unique(),
    customer_id: model.text().nullable(),
    customer_name: model.text(),
    rating: model.number(),
    message: model.text(),
    admin_reply: model.text().nullable(),
    admin_reply_by: model.text().nullable(),
    admin_reply_at: model.dateTime().nullable(),
  }
)

export default Testimonial
