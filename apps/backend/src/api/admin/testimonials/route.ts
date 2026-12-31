import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { serializeTestimonial } from "../../../modules/feedback/utils/serialize"
import { getFeedbackService } from "../../store/feedback/utils"

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const service = getFeedbackService(req)
  const testimonials = await service.listTestimonialsNewest(200)

  res.json({
    testimonials: testimonials.map((testimonial) =>
      serializeTestimonial(testimonial, {
        includeReply: true,
        includeCustomerId: true,
      })
    ),
  })
}
