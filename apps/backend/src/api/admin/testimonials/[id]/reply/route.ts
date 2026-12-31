import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { serializeTestimonial } from "../../../../../modules/feedback/utils/serialize"
import { replyTestimonialWorkflow } from "../../../../../workflows/feedback/feedback-workflows"
import { getAdminActor } from "../../../../utils/actor"
import { getFeedbackService } from "../../../../store/feedback/utils"

const MAX_REPLY_LENGTH = 1000

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  const id = req.params.id
  const service = getFeedbackService(req)

  let existing
  try {
    existing = await service.retrieveTestimonial(id)
  } catch {
    existing = null
  }
  if (!existing) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      "Testimoni tidak ditemukan."
    )
  }

  const body = ((req as unknown as { body?: Record<string, unknown> }).body ??
    {}) as Record<string, unknown>
  const rawReply = body.reply
  const reply =
    rawReply === null || rawReply === undefined
      ? null
      : String(rawReply).trim() || null

  if (reply && reply.length > MAX_REPLY_LENGTH) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      `Balasan maksimal ${MAX_REPLY_LENGTH} karakter.`
    )
  }

  const actor = reply ? await getAdminActor(req) : null
  const { result } = await replyTestimonialWorkflow(req.scope).run({
    input: {
      id,
      reply,
      admin_name: actor?.actor_name ?? null,
    },
  })

  res.json({
    testimonial: serializeTestimonial(result as never, {
      includeReply: true,
      includeCustomerId: true,
    }),
  })
}
