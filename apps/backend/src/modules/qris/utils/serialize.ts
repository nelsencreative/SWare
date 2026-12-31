export type SafeQrisPaymentSource = {
  id: string
  order_id: string
  status: string
  amount_snapshot: number | string | { numeric?: number | string }
  currency_code: string
  raw_payload_snapshot: string
  customer_note?: string | null
  rejection_note?: string | null
  admin_note?: string | null
  payment_proof_key?: string | null
  payment_proof_name?: string | null
  payment_proof_mime?: string | null
  payment_proof_size?: number | string | null
  payment_proof_uploaded_at?: Date | string | null
  payment_confirmation_at?: Date | string | null
  expires_at: Date | string
  confirmed_at?: Date | string | null
  completed_at?: Date | string | null
  canceled_at?: Date | string | null
  rejected_at?: Date | string | null
  expired_at?: Date | string | null
  created_at?: Date | string
  updated_at?: Date | string
}

export const toSafeQrisPayment = (payment: SafeQrisPaymentSource) => ({
  id: payment.id,
  order_id: payment.order_id,
  status: payment.status,
  amount_snapshot: Number(
    typeof payment.amount_snapshot === "object" &&
      payment.amount_snapshot !== null &&
      "numeric" in payment.amount_snapshot
      ? payment.amount_snapshot.numeric
      : payment.amount_snapshot
  ),
  currency_code: payment.currency_code,
  raw_payload_snapshot: payment.raw_payload_snapshot,
  customer_note: payment.customer_note ?? null,
  rejection_note: payment.rejection_note ?? null,
  admin_note: payment.admin_note ?? null,
  has_payment_proof: Boolean(payment.payment_proof_key),
  payment_proof_name: payment.payment_proof_name ?? null,
  payment_proof_mime: payment.payment_proof_mime ?? null,
  payment_proof_size:
    payment.payment_proof_size !== null &&
    payment.payment_proof_size !== undefined
      ? Number(payment.payment_proof_size)
      : null,
  payment_proof_uploaded_at: payment.payment_proof_uploaded_at ?? null,
  payment_confirmation_at: payment.payment_confirmation_at ?? null,
  expires_at: payment.expires_at,
  confirmed_at: payment.confirmed_at ?? null,
  completed_at: payment.completed_at ?? null,
  canceled_at: payment.canceled_at ?? null,
  rejected_at: payment.rejected_at ?? null,
  expired_at: payment.expired_at ?? null,
  created_at: payment.created_at,
  updated_at: payment.updated_at,
})
