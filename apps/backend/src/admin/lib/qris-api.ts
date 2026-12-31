export type AdminQrisPayment = {
  id: string
  order_id: string
  status:
    | "PENDING"
    | "CONFIRMED"
    | "COMPLETED"
    | "CANCELED"
    | "EXPIRED"
    | "REJECTED"
  amount_snapshot: number | string
  currency_code: string
  raw_payload_snapshot: string
  customer_note: string | null
  rejection_note: string | null
  admin_note: string | null
  has_payment_proof: boolean
  payment_proof_name: string | null
  payment_proof_mime: string | null
  payment_proof_size: number | null
  payment_proof_uploaded_at: string | null
  payment_confirmation_at: string | null
  expires_at: string
  confirmed_at: string | null
  completed_at: string | null
  canceled_at: string | null
  rejected_at: string | null
  expired_at: string | null
  created_at: string
  updated_at: string
}

export type AdminQrisHistory = {
  id: string
  payment_id: string
  previous_status: string | null
  new_status: string
  actor: "admin" | "system" | "customer"
  actor_id: string | null
  reason: string | null
  created_at: string
}

export type AdminQrisSettings = {
  id: string
  payment_timeout_minutes: number
  default_qris_payload: string
  updated_at: string | null
}

export const adminQrisFetch = async <T>(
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

export const formatWibDateTime = (value?: string | null): string => {
  if (!value) {
    return "-"
  }

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return "-"
  }

  return `${new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(date)} WIB`
}
