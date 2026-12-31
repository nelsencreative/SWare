import {
  acquireLockStep,
  cancelOrderWorkflow,
  releaseLockStep,
} from "@medusajs/medusa/core-flows"
import {
  createWorkflow,
  transform,
  when,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import {
  getQrisOrderStateStep,
  transitionQrisPaymentStep,
} from "./steps"

export const expireQrisPaymentWorkflow = createWorkflow(
  "expire-qris-payment",
  (input: { order_id: string }) => {
    const lockKey = transform({ input }, (data) => {
      return `qris-order-${data.input.order_id}`
    })

    acquireLockStep({ key: lockKey, timeout: 10, ttl: 30 })

    const transition = transitionQrisPaymentStep({
      order_id: input.order_id,
      target_status: "EXPIRED",
      actor: "system",
      reason: "Payment deadline passed",
    })

    const orderState = getQrisOrderStateStep({ order_id: input.order_id })

    when(
      "qris-expire-cancel-native-order",
      { transition, orderState },
      ({ transition, orderState }) => {
        return (
          transition.changed &&
          orderState.order_status !== "canceled" &&
          orderState.order_status !== "completed"
        )
      }
    ).then(() => {
      cancelOrderWorkflow.runAsStep({
        input: {
          order_id: input.order_id,
        },
      })
    })

    releaseLockStep({ key: lockKey })

    return new WorkflowResponse(transition)
  }
)
