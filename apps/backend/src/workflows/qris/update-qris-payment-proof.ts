import { MedusaError } from "@medusajs/framework/utils"
import { createStep, createWorkflow, StepResponse, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { QRIS_MODULE } from "../../modules/qris/constants"
import type QrisModuleService from "../../modules/qris/service"

type UpdateQrisPaymentProofWorkflowInput = {
  payment_id: string
  data: {
    payment_proof_key: string | null
    payment_proof_name: string | null
    payment_proof_mime: string | null
    payment_proof_size: number | null
    payment_proof_uploaded_at: Date | null
  }
}

type ProofCompensation = {
  payment_id: string
  previous: UpdateQrisPaymentProofWorkflowInput["data"]
}

const updateQrisPaymentProofStep = createStep<
  UpdateQrisPaymentProofWorkflowInput,
  unknown,
  ProofCompensation
>(
  "update-qris-payment-proof",
  async (input, { container }) => {
    const qrisService = container.resolve<QrisModuleService>(QRIS_MODULE)
    const [current] = await qrisService.listQrisPayments({ id: input.payment_id })

    if (!current) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `QRIS payment ${input.payment_id} was not found.`
      )
    }

    const updated = await qrisService.updatePaymentProof(
      input.payment_id,
      input.data
    )

    return new StepResponse(updated, {
      payment_id: input.payment_id,
      previous: {
        payment_proof_key: current.payment_proof_key ?? null,
        payment_proof_name: current.payment_proof_name ?? null,
        payment_proof_mime: current.payment_proof_mime ?? null,
        payment_proof_size:
          current.payment_proof_size !== null &&
          current.payment_proof_size !== undefined
            ? Number(current.payment_proof_size)
            : null,
        payment_proof_uploaded_at: current.payment_proof_uploaded_at ?? null,
      },
    })
  },
  async (compensation: ProofCompensation | undefined, { container }) => {
    if (!compensation) {
      return
    }
    const qrisService = container.resolve<QrisModuleService>(QRIS_MODULE)
    await qrisService.updatePaymentProof(
      compensation.payment_id,
      compensation.previous
    )
  }
)

export const updateQrisPaymentProofWorkflow = createWorkflow(
  "update-qris-payment-proof",
  (input: UpdateQrisPaymentProofWorkflowInput) => {
    const payment = updateQrisPaymentProofStep(input)
    return new WorkflowResponse(payment)
  }
)
