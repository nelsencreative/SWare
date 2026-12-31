import { createStep, createWorkflow, StepResponse, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { createQrisPaymentForOrder } from "../../modules/qris/utils/create-qris-payment"

type CreateQrisPaymentWorkflowInput = {
  order_id: string
  cart_id: string
}

const createQrisPaymentStep = createStep(
  "create-qris-payment",
  async (input: CreateQrisPaymentWorkflowInput, { container }) => {
    const result = await createQrisPaymentForOrder(container, input)
    return new StepResponse(result)
  }
)

export const createQrisPaymentWorkflow = createWorkflow(
  "create-qris-payment",
  (input: CreateQrisPaymentWorkflowInput) => {
    const payment = createQrisPaymentStep(input)
    return new WorkflowResponse(payment)
  }
)
