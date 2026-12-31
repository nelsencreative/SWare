import { MedusaService } from "@medusajs/framework/utils"
import {
  DEFAULT_PAYMENT_TIMEOUT_MINUTES,
  DEFAULT_QRIS_PAYLOAD,
  QRIS_SETTINGS_ID,
  type QrisActor,
  type QrisStatus,
} from "./constants"
import {
  QrisPayment,
  QrisPaymentHistory,
  QrisSettings,
} from "./models"

export type CreateQrisPaymentInput = {
  order_id: string
  amount_snapshot: number
  currency_code: string
  raw_payload_snapshot: string
  customer_note: string | null
  expires_at: Date
}

export type QrisPaymentUpdateData = {
  status?: QrisStatus
  rejection_note?: string | null
  admin_note?: string | null
  payment_proof_key?: string | null
  payment_proof_name?: string | null
  payment_proof_mime?: string | null
  payment_proof_size?: number | null
  payment_proof_uploaded_at?: Date | null
  payment_confirmation_at?: Date | null
  confirmed_at?: Date | null
  completed_at?: Date | null
  canceled_at?: Date | null
  rejected_at?: Date | null
  expired_at?: Date | null
}

export type CreateQrisHistoryInput = {
  payment_id: string
  previous_status: QrisStatus | null
  new_status: QrisStatus
  actor: QrisActor
  actor_id?: string | null
  reason?: string | null
}

class QrisModuleService extends MedusaService({
  QrisPayment,
  QrisSettings,
  QrisPaymentHistory,
}) {
  async getSettings() {
    const [existing] = await this.listQrisSettings({
      id: QRIS_SETTINGS_ID,
    })

    if (existing) {
      return existing
    }

    try {
      return await this.createQrisSettings({
        id: QRIS_SETTINGS_ID,
        payment_timeout_minutes: DEFAULT_PAYMENT_TIMEOUT_MINUTES,
        default_qris_payload: DEFAULT_QRIS_PAYLOAD,
      })
    } catch (error) {
      const [createdConcurrently] = await this.listQrisSettings({
        id: QRIS_SETTINGS_ID,
      })

      if (createdConcurrently) {
        return createdConcurrently
      }

      throw error
    }
  }

  async updateSettings(input: {
    payment_timeout_minutes: number
    default_qris_payload: string
  }) {
    await this.getSettings()

    await this.updateQrisSettings({
      id: QRIS_SETTINGS_ID,
      payment_timeout_minutes: input.payment_timeout_minutes,
      default_qris_payload: input.default_qris_payload,
    })

    return this.getSettings()
  }

  async getPaymentByOrder(orderId: string) {
    const [payment] = await this.listQrisPayments({ order_id: orderId })

    return payment ?? null
  }

  async createPaymentForOrder(input: CreateQrisPaymentInput) {
    const existing = await this.getPaymentByOrder(input.order_id)

    if (existing) {
      return { payment: existing, created: false }
    }

    try {
      const payment = await this.createQrisPayments({
        ...input,
        status: "PENDING",
      })

      return { payment, created: true }
    } catch (error) {
      const createdConcurrently = await this.getPaymentByOrder(input.order_id)

      if (createdConcurrently) {
        return { payment: createdConcurrently, created: false }
      }

      throw error
    }
  }

  async transitionPayment(
    paymentId: string,
    allowedFrom: QrisStatus | QrisStatus[],
    data: QrisPaymentUpdateData
  ) {
    const status = Array.isArray(allowedFrom)
      ? { $in: allowedFrom }
      : allowedFrom

    const updated = (await this.updateQrisPayments({
      selector: {
        id: paymentId,
        status,
      },
      data,
    } as unknown as Parameters<typeof this.updateQrisPayments>[0])) as Array<
      Awaited<ReturnType<QrisModuleService["getPaymentByOrder"]>>
    >

    return updated[0] ?? null
  }

  async revertTransition(
    paymentId: string,
    previousStatus: QrisStatus,
    targetStatus: QrisStatus,
    previousAdminNote?: string | null
  ) {
    const data: QrisPaymentUpdateData = { status: previousStatus }

    if (previousAdminNote !== undefined) {
      data.admin_note = previousAdminNote
    }

    if (targetStatus === "CONFIRMED") {
      data.confirmed_at = null
    } else if (targetStatus === "COMPLETED") {
      data.completed_at = null
    } else if (targetStatus === "CANCELED") {
      data.canceled_at = null
    } else if (targetStatus === "REJECTED") {
      data.rejected_at = null
      data.rejection_note = null
    } else if (targetStatus === "EXPIRED") {
      data.expired_at = null
    }

    await this.updateQrisPayments({
      id: paymentId,
      ...data,
    } as unknown as Parameters<typeof this.updateQrisPayments>[0])
  }

  async removeHistory(historyId: string) {
    await this.deleteQrisPaymentHistories([historyId])
  }

  async updateAdminNote(paymentId: string, adminNote: string | null) {
    const result = await this.updateQrisPayments({
      id: paymentId,
      admin_note: adminNote,
    } as unknown as Parameters<typeof this.updateQrisPayments>[0])

    const updated = Array.isArray(result) ? result[0] : result
    return updated ?? null
  }

  async updatePaymentProof(
    paymentId: string,
    data: {
      payment_proof_key: string | null
      payment_proof_name: string | null
      payment_proof_mime: string | null
      payment_proof_size: number | null
      payment_proof_uploaded_at: Date | null
    }
  ) {
    const result = await this.updateQrisPayments({
      id: paymentId,
      ...data,
    } as unknown as Parameters<typeof this.updateQrisPayments>[0])

    const updated = Array.isArray(result) ? result[0] : result
    return updated ?? null
  }

  async confirmPaymentByCustomer(paymentId: string) {
    const updated = (await this.updateQrisPayments({
      selector: {
        id: paymentId,
        status: "PENDING",
        payment_confirmation_at: null,
      },
      data: {
        payment_confirmation_at: new Date(),
      },
    } as unknown as Parameters<typeof this.updateQrisPayments>[0])) as Array<
      Awaited<ReturnType<QrisModuleService["getPaymentByOrder"]>>
    >

    if (updated.length) {
      return { payment: updated[0], alreadyConfirmed: false }
    }

    const [current] = await this.listQrisPayments({ id: paymentId })
    return {
      payment: current ?? null,
      alreadyConfirmed: Boolean(current?.payment_confirmation_at),
    }
  }

  async addHistory(input: CreateQrisHistoryInput) {
    return this.createQrisPaymentHistories({
      payment_id: input.payment_id,
      previous_status: input.previous_status,
      new_status: input.new_status,
      actor: input.actor,
      actor_id: input.actor_id ?? null,
      reason: input.reason ?? null,
    })
  }

  async listHistory(paymentId: string) {
    return this.listQrisPaymentHistories(
      { payment_id: paymentId },
      { order: { created_at: "ASC" } }
    )
  }
}

export default QrisModuleService
