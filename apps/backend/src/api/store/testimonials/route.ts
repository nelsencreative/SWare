import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { QRIS_MODULE } from "../../../modules/qris/constants"
import type QrisModuleService from "../../../modules/qris/service"
import { serializeTestimonial } from "../../../modules/feedback/utils/serialize"
import { createTestimonialWorkflow } from "../../../workflows/feedback/feedback-workflows"
import { maybeDispatchLowRatingTestimonial } from "../../../modules/agent/utils/monitoring"
import {
  getActorId,
  getCustomerProfile,
  getFeedbackService,
  getOrderOwnership,
} from "../feedback/utils"

const MAX_MESSAGE_LENGTH = 1000
const MAX_NAME_LENGTH = 80

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const service = getFeedbackService(req)
  const limitRaw = Number(
    (req.query as Record<string, unknown> | undefined)?.limit ?? 100
  )
  const limit = Number.isFinite(limitRaw)
    ? Math.min(Math.max(Math.trunc(limitRaw), 1), 200)
    : 100
  const testimonials = await service.listTestimonialsNewest(limit)

  res.json({
    testimonials: testimonials.map((testimonial) =>
      serializeTestimonial(testimonial, { includeReply: true })
    ),
  })
}

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  const body = ((req as unknown as { body?: Record<string, unknown> }).body ??
    {}) as Record<string, unknown>

  const orderId = String(body.order_id ?? "").trim()
  const name = String(body.name ?? "").trim()
  const message = String(body.message ?? "").trim()
  const rating = Number(body.rating)

  if (!orderId) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Order wajib dipilih untuk testimoni."
    )
  }

  if (name.length < 2 || name.length > MAX_NAME_LENGTH) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      `Nama harus 2-${MAX_NAME_LENGTH} karakter.`
    )
  }

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Rating harus berupa angka 1 sampai 5."
    )
  }

  if (message.length < 3 || message.length > MAX_MESSAGE_LENGTH) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      `Pesan testimoni harus 3-${MAX_MESSAGE_LENGTH} karakter.`
    )
  }

  const actorId = getActorId(req)
  if (!actorId) {
    throw new MedusaError(
      MedusaError.Types.UNAUTHORIZED,
      "Login terlebih dahulu untuk mengirim testimoni."
    )
  }

  const order = await getOrderOwnership(req, orderId)
  if (!order || (order.customer_id && order.customer_id !== actorId)) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      `Order ${orderId} tidak ditemukan.`
    )
  }

  const qrisService = req.scope.resolve<QrisModuleService>(QRIS_MODULE)
  const payment = await qrisService.getPaymentByOrder(orderId)
  if (!payment || payment.status !== "COMPLETED") {
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      "Testimoni hanya bisa dikirim setelah pesanan berstatus Completed."
    )
  }

  const service = getFeedbackService(req)
  const existing = await service.getTestimonialByOrder(orderId)
  if (existing) {
    throw new MedusaError(
      MedusaError.Types.CONFLICT,
      "Testimoni untuk pesanan ini sudah pernah dikirim."
    )
  }

  const profile = await getCustomerProfile(req, actorId)
  const { result } = await createTestimonialWorkflow(req.scope).run({
    input: {
      order_id: orderId,
      customer_id: actorId,
      customer_name: name || profile?.name || "Customer",
      rating,
      message,
    },
  })

  await maybeDispatchLowRatingTestimonial(req.scope, result as never)

  res.json({
    testimonial: serializeTestimonial(result as never, {
      includeReply: true,
    }),
  })
}
