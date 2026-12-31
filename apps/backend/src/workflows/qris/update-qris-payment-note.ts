import { MedusaError } from "@medusajs/framework/utils"
import { createStep, createWorkflow, StepResponse, transform, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import {
  acquireLockStep,
  releaseLockStep,
} from "@medusajs/medusa/core-flows"
import { QRIS_MODULE, MAX_ADMIN_NOTE_LENGTH } from "../../modules/qris/constants"
import type QrisModuleService from "../../modules/qris/service"

type UpdateQrisPaymentNoteWorkflowInput = {
  order_id: string
  note: string | null
}

type NoteCompensation = {
  payment_id: string
  previous_note: string | null
}

const updateQrisPaymentNoteStep = createStep<
  UpdateQrisPaymentNoteWorkflowInput,
  { changed: boolean },
  NoteCompensation | null
>(
  "update-qris-payment-note",
  async (input, { container }) => {
    const qrisService = container.resolve<QrisModuleService>(QRIS_MODULE)
    const payment = await qrisService.getPaymentByOrder(input.order_id)

    if (!payment) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `QRIS payment for order ${input.order_id} was not found.`
      )
    }

    const trimmed = typeof input.note === "string" ? input.note.trim() : ""
    const nextNote = trimmed.length ? trimmed : null

    if (nextNote && nextNote.length > MAX_ADMIN_NOTE_LENGTH) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        `Admin note must be ${MAX_ADMIN_NOTE_LENGTH} characters or fewer.`
      )
    }

    if ((payment.admin_note ?? null) === nextNote) {
      return new StepResponse({ changed: false }, null)
    }

    await qrisService.updateAdminNote(payment.id, nextNote)

    return new StepResponse(
      { changed: true },
      { payment_id: payment.id, previous_note: payment.admin_note ?? null }
    )
  },
  async (compensation: NoteCompensation | null | undefined, { container }) => {
    if (!compensation) {
      return
    }

    const qrisService = container.resolve<QrisModuleService>(QRIS_MODULE)
    await qrisService.updateAdminNote(
      compensation.payment_id,
      compensation.previous_note
    )
  }
)

export const updateQrisPaymentNoteWorkflow = createWorkflow(
  "update-qris-payment-note",
  (input: UpdateQrisPaymentNoteWorkflowInput) => {
    const lockKey = transform({ input }, (data) => {
      return `qris-order-${data.input.order_id}`
    })

    acquireLockStep({ key: lockKey, timeout: 10, ttl: 30 })

    const result = updateQrisPaymentNoteStep(input)

    releaseLockStep({ key: lockKey })

    return new WorkflowResponse(result)
  }
)
