export type AdminTestimonial = {
  id: string
  order_id: string
  customer_id: string | null
  customer_name: string
  rating: number
  message: string
  admin_reply: string | null
  admin_reply_by: string | null
  admin_reply_at: string | null
  created_at?: string
  updated_at?: string
}

export type AdminHelpReport = {
  id: string
  order_id: string | null
  customer_id: string | null
  customer_name: string
  message: string
  source: string | null
  status: "pending" | "confirmed" | "completed"
  created_at?: string
  updated_at?: string
}

export const REPORT_STATUSES = [
  "pending",
  "confirmed",
  "completed",
] as const

export type ReportStatus = (typeof REPORT_STATUSES)[number]

export const adminFeedbackFetch = async <T>(
  url: string,
  init?: RequestInit
): Promise<T> => {
  const response = await fetch(url, {
    ...init,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  })

  const data = (await response.json().catch(() => ({}))) as {
    message?: string
  }

  if (!response.ok) {
    throw new Error(data.message || "Request failed")
  }

  return data as T
}

export const formatFeedbackDate = (value?: string | null): string => {
  if (!value) return "-"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "-"
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date)
}

export const formatSourceLabel = (source?: string | null): string => {
  switch (source) {
    case "order":
      return "Detail Order"
    case "home":
      return "Home"
    case "footer":
      return "Footer"
    case "product":
      return "Produk"
    case "testimonial":
      return "Testimoni"
    default:
      return "Lainnya"
  }
}
