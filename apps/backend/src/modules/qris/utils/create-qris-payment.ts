import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import type { MedusaContainer } from "@medusajs/framework/types"
import {
  MANUAL_PAYMENT_PROVIDER_ID,
  MAX_CUSTOMER_NOTE_LENGTH,
  QRIS_MODULE,
} from "../constants"
import type QrisModuleService from "../service"

type CartProviderRow = {
  id: string
  payment_collection?: {
    payment_sessions?: Array<{ provider_id?: string | null } | null> | null
  } | null
}

type OrderSnapshotRow = {
  id: string
  total?: number | string | null
  currency_code?: string | null
  metadata?: Record<string, unknown> | null
}

const extractCustomerNote = (
  metadata: Record<string, unknown> | null | undefined
): string | null => {
  const value = metadata?.customer_note

  if (value === undefined || value === null || value === "") {
    return null
  }

  if (typeof value !== "string") {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Customer note must be text."
    )
  }

  if (value.length > MAX_CUSTOMER_NOTE_LENGTH) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      `Customer note must be ${MAX_CUSTOMER_NOTE_LENGTH} characters or fewer.`
    )
  }

  return value
}

export const createQrisPaymentForOrder = async (
  container: MedusaContainer,
  input: { order_id: string; cart_id: string }
): Promise<{ id: string; status: string } | null> => {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const qrisService = container.resolve<QrisModuleService>(QRIS_MODULE)

  const { data: carts } = await query.graph({
    entity: "cart",
    fields: ["id", "payment_collection.payment_sessions.provider_id"],
    filters: { id: input.cart_id },
  })

  const cart = carts[0] as CartProviderRow | undefined
  const providerIds = (cart?.payment_collection?.payment_sessions ?? [])
    .map((session) => session?.provider_id)
    .filter((providerId): providerId is string => Boolean(providerId))

  if (!providerIds.includes(MANUAL_PAYMENT_PROVIDER_ID)) {
    return null
  }

  const { data: orders } = await query.graph({
    entity: "order",
    fields: ["id", "total", "currency_code", "metadata"],
    filters: { id: input.order_id },
  })

  const order = orders[0] as OrderSnapshotRow | undefined

  if (!order) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      `Order ${input.order_id} was not found.`
    )
  }

  const amount = Number(order.total ?? 0)

  if (!Number.isFinite(amount) || !order.currency_code) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Order is missing a valid total or currency for QRIS payment."
    )
  }

  const customerNote = extractCustomerNote(order.metadata)
  const settings = await qrisService.getSettings()
  const expiresAt = new Date(
    Date.now() + settings.payment_timeout_minutes * 60 * 1000
  )

  const { payment, created } = await qrisService.createPaymentForOrder({
    order_id: order.id,
    amount_snapshot: amount,
    currency_code: order.currency_code.toLowerCase(),
    raw_payload_snapshot: settings.default_qris_payload,
    customer_note: customerNote,
    expires_at: expiresAt,
  })

  if (created) {
    await qrisService.addHistory({
      payment_id: payment.id,
      previous_status: null,
      new_status: "PENDING",
      actor: "system",
      reason: "Order placed",
    })
  }

  return { id: payment.id, status: payment.status }
}
