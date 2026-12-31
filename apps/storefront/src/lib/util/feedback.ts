export type StoreTestimonial = {
  id: string
  order_id: string
  customer_name: string
  rating: number
  message: string
  admin_reply: string | null
  admin_reply_by: string | null
  admin_reply_at: string | null
  created_at?: string
  updated_at?: string
}

export type StoreTestimonialPreview = {
  id: string
  customer_name: string
  rating: number
  message: string
  created_at?: string
}

export type StoreHelpReportStatus = "pending" | "confirmed" | "completed"

export type StoreHelpReport = {
  id: string
  order_id: string | null
  customer_id: string | null
  customer_name: string
  message: string
  source: string | null
  status: StoreHelpReportStatus
  created_at?: string
  updated_at?: string
}

export const formatFeedbackDate = (value?: string | null): string => {
  if (!value) return "-"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "-"
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date)
}

export const helpReportStatusLabel = (status: StoreHelpReportStatus) => {
  if (status === "pending") return "Pending"
  if (status === "confirmed") return "Confirmed"
  return "Completed"
}
