import {
  acquireLockStep,
  cancelOrderWorkflow,
  capturePaymentWorkflow,
  markPaymentCollectionAsPaid,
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
  type QrisTransitionInput,
} from "./steps"

export type UpdateQrisPaymentStatusWorkflowInput = QrisTransitionInput

export const updateQrisPaymentStatusWorkflow = createWorkflow(
  "update-qris-payment-status",
  (input: UpdateQrisPaymentStatusWorkflowInput) => {
    const lockKey = transform({ input }, (data) => {
      return `qris-order-${data.input.order_id}`
    })
    const actorId = transform({ input }, (data) => {
      return data.input.actor_id ?? undefined
    })

    acquireLockStep({ key: lockKey, timeout: 10, ttl: 30 })

    const transition = transitionQrisPaymentStep(input)
    const orderState = getQrisOrderStateStep({ order_id: input.order_id })

    when(
      "qris-confirm-capture",
      { transition, orderState },
      ({ transition, orderState }) => {
        return (
          transition.changed &&
          transition.payment.status === "CONFIRMED" &&
          Boolean(orderState.payment_id) &&
          !orderState.payment_captured &&
          !orderState.payment_canceled
        )
      }
    ).then(() => {
      capturePaymentWorkflow.runAsStep({
        input: {
          payment_id: orderState.payment_id as string,
          captured_by: actorId,
        },
      })
    })

    when(
      "qris-confirm-mark-paid",
      { transition, orderState },
      ({ transition, orderState }) => {
        return (
          transition.changed &&
          transition.payment.status === "CONFIRMED" &&
          !orderState.payment_id &&
          Boolean(orderState.payment_collection_id) &&
          orderState.payment_collection_status !== "completed" &&
          orderState.payment_collection_status !== "canceled"
        )
      }
    ).then(() => {
      markPaymentCollectionAsPaid.runAsStep({
        input: {
          order_id: input.order_id,
          payment_collection_id: orderState.payment_collection_id as string,
          captured_by: actorId,
        },
      })
    })

    when(
      "qris-cancel-native-order",
      { transition, orderState },
      ({ transition, orderState }) => {
        return (
          transition.changed &&
          ["CANCELED", "REJECTED", "EXPIRED"].includes(
            transition.payment.status
          ) &&
          orderState.order_status !== "canceled" &&
          orderState.order_status !== "completed"
        )
      }
    ).then(() => {
      cancelOrderWorkflow.runAsStep({
        input: {
          order_id: input.order_id,
          canceled_by: actorId,
        },
      })
    })

    releaseLockStep({ key: lockKey })

    return new WorkflowResponse(transition)
  }
)
