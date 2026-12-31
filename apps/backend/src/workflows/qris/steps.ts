import { MedusaError, ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import {
  MAX_ADMIN_NOTE_LENGTH,
  MAX_REJECTION_NOTE_LENGTH,
  QRIS_MODULE,
  QRIS_STATUS_TIMESTAMP_FIELD,
  QRIS_STATUS_TRANSITIONS,
  type QrisActor,
  type QrisStatus,
} from "../../modules/qris/constants"
import type QrisModuleService from "../../modules/qris/service"

export type QrisTransitionInput = {
  order_id: string
  target_status: QrisStatus
  actor: QrisActor
  actor_id?: string | null
  reason?: string | null
  admin_note?: string | null
}

type QrisPaymentRecord = {
  id: string
  order_id: string
  status: QrisStatus
  expires_at: Date | string
  rejection_note?: string | null
  admin_note?: string | null
}

type OrderStateRow = {
  id: string
  status?: string | null
  payment_collections?: Array<{
    id?: string | null
    status?: string | null
    payments?: Array<{
      id?: string | null
      captured_at?: string | Date | null
      canceled_at?: string | Date | null
    } | null> | null
  } | null> | null
}

type TransitionCompensation = {
  payment_id: string
  previous_status: QrisStatus
  target_status: QrisStatus
  history_id: string
  previous_admin_note?: string | null
}

export const transitionQrisPaymentStep = createStep<
  QrisTransitionInput,
  { payment: QrisPaymentRecord; changed: boolean },
  TransitionCompensation | null
>(
  "transition-qris-payment",
  async (input, { container }) => {
    const qrisService = container.resolve<QrisModuleService>(QRIS_MODULE)
    const payment = (await qrisService.getPaymentByOrder(
      input.order_id
    )) as QrisPaymentRecord | null

    if (!payment) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `QRIS payment for order ${input.order_id} was not found.`
      )
    }

    if (payment.status === input.target_status) {
      return new StepResponse({ payment, changed: false }, null)
    }

    const now = new Date()
    const expiresAt = new Date(payment.expires_at)

    if (input.target_status === "EXPIRED") {
      if (payment.status !== "PENDING") {
        return new StepResponse({ payment, changed: false }, null)
      }

      if (expiresAt.getTime() > now.getTime()) {
        return new StepResponse({ payment, changed: false }, null)
      }

      if (input.actor !== "system") {
        throw new MedusaError(
          MedusaError.Types.NOT_ALLOWED,
          "Expired status is managed automatically by the system."
        )
      }
    } else {
      if (payment.status === "PENDING" && expiresAt.getTime() <= now.getTime()) {
        throw new MedusaError(
          MedusaError.Types.NOT_ALLOWED,
          "Payment has expired. Refresh to see the current status."
        )
      }

      if (input.actor === "customer" && input.target_status !== "CANCELED") {
        throw new MedusaError(
          MedusaError.Types.NOT_ALLOWED,
          "Customers can only cancel pending payments."
        )
      }

      const allowed =
        QRIS_STATUS_TRANSITIONS[payment.status as QrisStatus] ?? []

      if (!allowed.includes(input.target_status)) {
        throw new MedusaError(
          MedusaError.Types.NOT_ALLOWED,
          `Cannot change payment status from ${payment.status} to ${input.target_status}.`
        )
      }

      if (input.target_status === "REJECTED") {
        const rejectionNote = (input.reason ?? "").trim()

        if (!rejectionNote) {
          throw new MedusaError(
            MedusaError.Types.INVALID_DATA,
            "A rejection reason is required."
          )
        }

        if (rejectionNote.length > MAX_REJECTION_NOTE_LENGTH) {
          throw new MedusaError(
            MedusaError.Types.INVALID_DATA,
            `Rejection reason must be ${MAX_REJECTION_NOTE_LENGTH} characters or fewer.`
          )
        }
      }
    }

    const reason =
      typeof input.reason === "string" && input.reason.trim().length > 0
        ? input.reason.trim()
        : null

    const updateData: {
      status: QrisStatus
      rejection_note?: string | null
      admin_note?: string | null
      confirmed_at?: Date
      completed_at?: Date
      canceled_at?: Date
      rejected_at?: Date
      expired_at?: Date
    } = { status: input.target_status }

    const nextAdminNote =
      typeof input.admin_note === "string" && input.admin_note.trim().length > 0
        ? input.admin_note.trim()
        : null

    if (nextAdminNote && nextAdminNote.length > MAX_ADMIN_NOTE_LENGTH) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        `Admin note must be ${MAX_ADMIN_NOTE_LENGTH} characters or fewer.`
      )
    }

    if (nextAdminNote) {
      updateData.admin_note = nextAdminNote
    }

    if (input.target_status !== "PENDING") {
      updateData[QRIS_STATUS_TIMESTAMP_FIELD[input.target_status]] = now
    }

    if (input.target_status === "REJECTED") {
      updateData.rejection_note = reason
    }

    const updated = await qrisService.transitionPayment(
      payment.id,
      payment.status as QrisStatus,
      updateData
    )

    if (!updated) {
      throw new MedusaError(
        MedusaError.Types.CONFLICT,
        "Payment status changed concurrently. Refresh and try again."
      )
    }

    const history = await qrisService.addHistory({
      payment_id: payment.id,
      previous_status: payment.status as QrisStatus,
      new_status: input.target_status,
      actor: input.actor,
      actor_id: input.actor_id ?? null,
      reason,
    })

    return new StepResponse(
      { payment: updated as QrisPaymentRecord, changed: true },
      {
        payment_id: payment.id,
        previous_status: payment.status as QrisStatus,
        target_status: input.target_status,
        history_id: history.id,
        ...(nextAdminNote !== null
          ? { previous_admin_note: payment.admin_note ?? null }
          : {}),
      } satisfies TransitionCompensation
    )
  },
  async (
    compensation: TransitionCompensation | null | undefined,
    { container }
  ) => {
    if (!compensation) {
      return
    }

    const qrisService = container.resolve<QrisModuleService>(QRIS_MODULE)
    await qrisService.revertTransition(
      compensation.payment_id,
      compensation.previous_status,
      compensation.target_status,
      compensation.previous_admin_note
    )
    await qrisService.removeHistory(compensation.history_id)
  }
)

export const getQrisOrderStateStep = createStep(
  "get-qris-order-state",
  async (input: { order_id: string }, { container }) => {
    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    const { data } = await query.graph({
      entity: "order",
      fields: [
        "id",
        "status",
        "payment_collections.id",
        "payment_collections.status",
        "payment_collections.payments.id",
        "payment_collections.payments.captured_at",
        "payment_collections.payments.canceled_at",
      ],
      filters: { id: input.order_id },
    })

    const order = data[0] as OrderStateRow | undefined
    const paymentCollection = order?.payment_collections?.[0]
    const payment = paymentCollection?.payments?.[0]

    return new StepResponse({
      order_status: order?.status ?? null,
      payment_collection_id: paymentCollection?.id ?? null,
      payment_collection_status: paymentCollection?.status ?? null,
      payment_id: payment?.id ?? null,
      payment_captured: Boolean(payment?.captured_at),
      payment_canceled: Boolean(payment?.canceled_at),
    })
  }
)
