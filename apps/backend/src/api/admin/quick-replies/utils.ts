import type { MedusaRequest } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import {
  QUICK_REPLY_KINDS,
  type QuickReplyKind,
} from "../../../modules/feedback/service"

const MAX_TITLE_LENGTH = 80
const MAX_CONTENT_LENGTH = 1000

export const parseQuickReplyKind = (value: unknown): QuickReplyKind => {
  const kind = String(value ?? "").trim() as QuickReplyKind
  if (!QUICK_REPLY_KINDS.includes(kind)) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Kategori Quick Replies tidak valid."
    )
  }
  return kind
}

export const readQuickReplyBody = (req: MedusaRequest) => {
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

export const parseQuickReplyFields = (body: Record<string, unknown>) => {
  const title = String(body.title ?? "").trim()
  const content = String(body.content ?? "").trim()

  if (title.length < 2 || title.length > MAX_TITLE_LENGTH) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      `Judul template harus 2-${MAX_TITLE_LENGTH} karakter.`
    )
  }
  if (content.length < 2 || content.length > MAX_CONTENT_LENGTH) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      `Isi template harus 2-${MAX_CONTENT_LENGTH} karakter.`
    )
  }

  return { title, content }
}
