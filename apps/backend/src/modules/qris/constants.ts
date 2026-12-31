export const QRIS_MODULE = "qris"

export const QRIS_SETTINGS_ID = "qris_settings"

export const DEFAULT_QRIS_PAYLOAD =
  "00020101021126610014COM.GO-JEK.WWW01189360091432357495300210G2357495300303UMI51440014ID.CO.QRIS.WWW0215ID10254189602700303UMI5204899953033605802ID5924NELSEN CREATIVE, Digital6011PROBOLINGGO61056721162070703A01630404E8"

export const DEFAULT_PAYMENT_TIMEOUT_MINUTES = 30

export const MAX_PAYMENT_TIMEOUT_MINUTES = 1440

export const MAX_CUSTOMER_NOTE_LENGTH = 1000

export const MAX_REJECTION_NOTE_LENGTH = 1000

export const MAX_ADMIN_NOTE_LENGTH = 1000

export const MANUAL_PAYMENT_PROVIDER_ID = "pp_system_default"

export const QRIS_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "COMPLETED",
  "CANCELED",
  "EXPIRED",
  "REJECTED",
] as const

export type QrisStatus = (typeof QRIS_STATUSES)[number]

export const QRIS_ACTORS = ["admin", "system", "customer"] as const

export type QrisActor = (typeof QRIS_ACTORS)[number]

export const QRIS_STATUS_TRANSITIONS: Record<QrisStatus, QrisStatus[]> = {
  PENDING: ["CONFIRMED", "CANCELED", "REJECTED", "EXPIRED"],
  CONFIRMED: ["COMPLETED"],
  COMPLETED: [],
  CANCELED: [],
  EXPIRED: [],
  REJECTED: [],
}

export const QRIS_STATUS_TIMESTAMP_FIELD: Record<
  Exclude<QrisStatus, "PENDING">,
  "confirmed_at" | "completed_at" | "canceled_at" | "rejected_at" | "expired_at"
> = {
  CONFIRMED: "confirmed_at",
  COMPLETED: "completed_at",
  CANCELED: "canceled_at",
  REJECTED: "rejected_at",
  EXPIRED: "expired_at",
}
