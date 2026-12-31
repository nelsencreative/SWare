export const MAX_CUSTOMER_NOTE_LENGTH = 1000

export type StoreQrisStatus =
  | "PENDING"
  | "CONFIRMED"
  | "COMPLETED"
  | "CANCELED"
  | "EXPIRED"
  | "REJECTED"

export type StoreQrisPayment = {
  id: string
  order_id: string
  status: StoreQrisStatus
  amount_snapshot: number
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
  qr_svg: string | null
}

export const formatWibDateTime = (value?: string | Date | null): string => {
  if (!value) {
    return "-"
  }

  const date = value instanceof Date ? value : new Date(value)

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
