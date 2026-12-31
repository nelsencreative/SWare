import { z } from "@medusajs/framework/zod"
import {
  MAX_ADMIN_NOTE_LENGTH,
  MAX_PAYMENT_TIMEOUT_MINUTES,
  MAX_REJECTION_NOTE_LENGTH,
} from "../../../modules/qris/constants"

export const AdminUpdateQrisSettingsBody = z.object({
  payment_timeout_minutes: z
    .number()
    .int()
    .min(1)
    .max(MAX_PAYMENT_TIMEOUT_MINUTES),
  default_qris_payload: z.string().min(1).max(4000),
})

export type AdminUpdateQrisSettingsBodyType = z.infer<
  typeof AdminUpdateQrisSettingsBody
>

export const AdminPreviewQrisPayloadBody = z.object({
  default_qris_payload: z.string().min(1).max(4000),
})

export const AdminUpdateQrisPaymentStatusBody = z.object({
  status: z.enum(["PENDING", "CONFIRMED", "COMPLETED", "CANCELED", "REJECTED"]),
  reason: z.string().max(MAX_REJECTION_NOTE_LENGTH).optional().nullable(),
  admin_note: z.string().max(MAX_ADMIN_NOTE_LENGTH).optional().nullable(),
})

export const AdminUpdateQrisPaymentNoteBody = z.object({
  note: z.string().max(MAX_ADMIN_NOTE_LENGTH).nullable(),
})
