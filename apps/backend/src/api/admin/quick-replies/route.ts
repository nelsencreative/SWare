import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { createQuickReplyWorkflow } from "../../../workflows/feedback/feedback-workflows"
import { getFeedbackService } from "../../store/feedback/utils"
import {
  parseQuickReplyFields,
  parseQuickReplyKind,
  readQuickReplyBody,
} from "./utils"

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const service = getFeedbackService(req)
  const kindRaw = (req.query as Record<string, unknown> | undefined)?.kind
  const kind =
    typeof kindRaw === "string" && kindRaw.trim()
      ? parseQuickReplyKind(kindRaw)
      : undefined

  const replies = await service.listQuickRepliesByKind(kind)

  res.json({ quick_replies: replies })
}

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  const body = readQuickReplyBody(req)
  const kind = parseQuickReplyKind(body.kind)
  const { title, content } = parseQuickReplyFields(body)

  const { result } = await createQuickReplyWorkflow(req.scope).run({
    input: { kind, title, content },
  })

  res.json({ quick_reply: result })
}
