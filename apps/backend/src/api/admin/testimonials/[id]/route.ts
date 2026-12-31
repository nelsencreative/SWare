import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { deleteTestimonialWorkflow } from "../../../../workflows/feedback/feedback-workflows"
import { getFeedbackService } from "../../../store/feedback/utils"

export const DELETE = async (req: MedusaRequest, res: MedusaResponse) => {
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

  await deleteTestimonialWorkflow(req.scope).run({ input: { id } })

  res.json({ success: true })
}
