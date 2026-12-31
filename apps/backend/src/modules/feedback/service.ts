import { MedusaService } from "@medusajs/framework/utils"
import { HelpReport, QuickReply, Testimonial } from "./models"

export const FEEDBACK_MODULE = "feedback"

export const QUICK_REPLY_KINDS = ["testimonial", "order_note"] as const
export type QuickReplyKind = (typeof QUICK_REPLY_KINDS)[number]

export type TestimonialRecord = {
  id: string
  order_id: string
  customer_id: string | null
  customer_name: string
  rating: number
  message: string
  admin_reply: string | null
  admin_reply_by: string | null
  admin_reply_at: Date | string | null
  created_at?: Date | string
  updated_at?: Date | string
}

export type HelpReportRecord = {
  id: string
  customer_id: string | null
  order_id: string | null
  customer_name: string
  message: string
  source: string | null
  status: "pending" | "confirmed" | "completed"
  created_at?: Date | string
  updated_at?: Date | string
}

export type QuickReplyRecord = {
  id: string
  kind: QuickReplyKind
  title: string
  content: string
  sort_order: number
  created_at?: Date | string
  updated_at?: Date | string
}

class FeedbackModuleService extends MedusaService({
  Testimonial,
  HelpReport,
  QuickReply,
}) {
  async getTestimonialByOrder(orderId: string) {
    const [testimonial] = (await this.listTestimonials({
      order_id: orderId,
    })) as TestimonialRecord[]
    return testimonial ?? null
  }

  async listTestimonialsNewest(limit = 100) {
    return (await this.listTestimonials(
      {},
      { order: { created_at: "DESC" }, take: limit }
    )) as TestimonialRecord[]
  }

  async listReportsNewest(limit = 200) {
    return (await this.listHelpReports(
      {},
      { order: { created_at: "DESC" }, take: limit }
    )) as HelpReportRecord[]
  }

  async listReportsForCustomer(customerId: string, orderId?: string | null) {
    const filters: Record<string, unknown> = { customer_id: customerId }
    if (orderId) {
      filters.order_id = orderId
    }
    return (await this.listHelpReports(filters, {
      order: { created_at: "DESC" },
    })) as HelpReportRecord[]
  }

  async listQuickRepliesByKind(kind?: string) {
    const filters: Record<string, unknown> = {}
    if (kind) {
      filters.kind = kind
    }
    return (await this.listQuickReplies(filters, {
      order: { sort_order: "ASC", created_at: "ASC" },
    })) as QuickReplyRecord[]
  }
}

export default FeedbackModuleService
