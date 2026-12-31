import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { serializeTestimonial } from "../../../../../modules/feedback/utils/serialize"
import {
  getActorId,
  getFeedbackService,
  getOrderOwnership,
} from "../../../feedback/utils"

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const orderId = req.params.order_id
  const order = await getOrderOwnership(req, orderId)
  const actorId = getActorId(req)

  if (!order) {
    res.status(404).json({ message: "Order tidak ditemukan." })
    return
  }

  if (actorId && order.customer_id && actorId !== order.customer_id) {
    res.status(404).json({ message: "Order tidak ditemukan." })
    return
  }

  const service = getFeedbackService(req)
  const testimonial = await service.getTestimonialByOrder(orderId)

  res.json({
    testimonial: testimonial
      ? serializeTestimonial(testimonial, { includeReply: true })
      : null,
  })
}
