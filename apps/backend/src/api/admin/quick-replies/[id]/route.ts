import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import {
  deleteQuickReplyWorkflow,
  updateQuickReplyWorkflow,
} from "../../../../workflows/feedback/feedback-workflows"
import { getFeedbackService } from "../../../store/feedback/utils"
import { parseQuickReplyFields, readQuickReplyBody } from "../utils"

const ensureExists = async (req: MedusaRequest, id: string) => {
  const service = getFeedbackService(req)
  try {
    return await service.retrieveQuickReply(id)
  } catch {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      "Template Quick Replies tidak ditemukan."
    )
  }
}

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  const id = req.params.id
  await ensureExists(req, id)

  const body = readQuickReplyBody(req)
  const { title, content } = parseQuickReplyFields(body)

  await updateQuickReplyWorkflow(req.scope).run({
    input: { id, title, content },
  })

  const service = getFeedbackService(req)
  const updated = await service.retrieveQuickReply(id)
  res.json({ quick_reply: updated })
}

export const DELETE = async (req: MedusaRequest, res: MedusaResponse) => {
  const id = req.params.id
  await ensureExists(req, id)

  await deleteQuickReplyWorkflow(req.scope).run({ input: { id } })

  res.json({ success: true })
}
