import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { serializeTestimonial } from "../../../../modules/feedback/utils/serialize"
import { getFeedbackService } from "../../feedback/utils"

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const service = getFeedbackService(req)
  const limitRaw = Number(
    (req.query as Record<string, unknown> | undefined)?.limit ?? 6
  )
  const limit = Number.isFinite(limitRaw)
    ? Math.min(Math.max(Math.trunc(limitRaw), 1), 24)
    : 6
  const testimonials = await service.listTestimonialsNewest(limit)

  res.json({
    testimonials: testimonials.map((testimonial) =>
      serializeTestimonial(testimonial, { includeReply: false })
    ),
  })
}
