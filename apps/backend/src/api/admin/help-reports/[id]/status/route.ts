import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { serializeHelpReport } from "../../../../../modules/feedback/utils/serialize"
import { updateHelpReportStatusWorkflow } from "../../../../../workflows/feedback/feedback-workflows"
import { getFeedbackService } from "../../../../store/feedback/utils"

const STATUSES = ["pending", "confirmed", "completed"] as const

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  const id = req.params.id
  const service = getFeedbackService(req)

  let existing
  try {
    existing = await service.retrieveHelpReport(id)
  } catch {
    existing = null
  }
  if (!existing) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      "Laporan tidak ditemukan."
    )
  }

  const body = ((req as unknown as { body?: Record<string, unknown> }).body ??
    {}) as Record<string, unknown>
  const status = String(body.status ?? "").trim() as
    | "pending"
    | "confirmed"
    | "completed"

  if (!STATUSES.includes(status)) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Status harus pending, confirmed, atau completed."
    )
  }

  const { result } = await updateHelpReportStatusWorkflow(req.scope).run({
    input: { id, status },
  })

  res.json({ report: serializeHelpReport(result as never) })
}
