import type { HelpReportRecord, TestimonialRecord } from "../service"

export const serializeTestimonial = (
  testimonial: TestimonialRecord,
  options: { includeReply?: boolean; includeCustomerId?: boolean } = {}
) => {
  const includeReply = options.includeReply !== false
  return {
    id: testimonial.id,
    order_id: testimonial.order_id,
    customer_name: testimonial.customer_name,
    rating: Number(testimonial.rating),
    message: testimonial.message,
    ...(options.includeCustomerId
      ? { customer_id: testimonial.customer_id }
      : {}),
    ...(includeReply
      ? {
          admin_reply: testimonial.admin_reply ?? null,
          admin_reply_by: testimonial.admin_reply_by ?? null,
          admin_reply_at: testimonial.admin_reply_at ?? null,
        }
      : {}),
    created_at: testimonial.created_at,
    updated_at: testimonial.updated_at,
  }
}

export const serializeHelpReport = (report: HelpReportRecord) => ({
  id: report.id,
  order_id: report.order_id ?? null,
  customer_id: report.customer_id ?? null,
  customer_name: report.customer_name,
  message: report.message,
  source: report.source ?? null,
  status: report.status,
  created_at: report.created_at,
  updated_at: report.updated_at,
})
