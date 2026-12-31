import { adminFeedbackFetch } from "./feedback-api"

export type QuickReplyKind = "testimonial" | "order_note"

export type AdminQuickReply = {
  id: string
  kind: QuickReplyKind
  title: string
  content: string
  sort_order: number
  created_at?: string
  updated_at?: string
}

export const QUICK_REPLY_KIND_LABELS: Record<QuickReplyKind, string> = {
  testimonial: "Testimoni",
  order_note: "Catatan Order",
}

export const listQuickReplies = async (kind: QuickReplyKind) => {
  const data = await adminFeedbackFetch<{ quick_replies: AdminQuickReply[] }>(
    `/admin/quick-replies?kind=${encodeURIComponent(kind)}`
  )
  return data.quick_replies ?? []
}

export const createQuickReply = async (
  kind: QuickReplyKind,
  title: string,
  content: string
) => {
  const data = await adminFeedbackFetch<{ quick_reply: AdminQuickReply }>(
    "/admin/quick-replies",
    {
      method: "POST",
      body: JSON.stringify({ kind, title, content }),
    }
  )
  return data.quick_reply
}

export const updateQuickReply = async (
  id: string,
  title: string,
  content: string
) => {
  const data = await adminFeedbackFetch<{ quick_reply: AdminQuickReply }>(
    `/admin/quick-replies/${id}`,
    {
      method: "POST",
      body: JSON.stringify({ title, content }),
    }
  )
  return data.quick_reply
}

export const deleteQuickReply = async (id: string) => {
  await adminFeedbackFetch(`/admin/quick-replies/${id}`, {
    method: "DELETE",
  })
}

export const reorderQuickReplies = async (
  kind: QuickReplyKind,
  ids: string[]
) => {
  const data = await adminFeedbackFetch<{
    quick_replies: AdminQuickReply[]
  }>("/admin/quick-replies/reorder", {
    method: "POST",
    body: JSON.stringify({ kind, ids }),
  })
  return data.quick_replies ?? []
}
