import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { QUICK_REPLY_KINDS } from "../../../../modules/feedback/service"
import { reorderQuickRepliesWorkflow } from "../../../../workflows/feedback/feedback-workflows"

const readBody = (req: MedusaRequest) => {
  const raw = (req as unknown as { body?: unknown }).body
  if (typeof raw === "string" && raw.trim()) {
    try {
      const parsed = JSON.parse(raw)
      if (parsed && typeof parsed === "object") {
        return parsed as Record<string, unknown>
      }
    } catch {
      return {} as Record<string, unknown>
    }
  }
  return (raw ?? {}) as Record<string, unknown>
}

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  const body = readBody(req)
  const kind = String(body.kind ?? "").trim()
  if (!QUICK_REPLY_KINDS.includes(kind as never)) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Kategori Quick Replies tidak valid."
    )
  }

  const rawIds = body.ids
  const ids = Array.isArray(rawIds)
    ? rawIds.map((item) => String(item).trim()).filter(Boolean)
    : []

  if (ids.length > 200 || new Set(ids).size !== ids.length) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Daftar urutan Quick Replies tidak valid."
    )
  }

  const { result } = await reorderQuickRepliesWorkflow(req.scope).run({
    input: { kind, ids },
  })

  res.json({ quick_replies: result })
}
