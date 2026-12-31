import { cancelOrderWorkflow } from "@medusajs/medusa/core-flows"
import { QRIS_MODULE } from "../../modules/qris/constants"
import type QrisModuleService from "../../modules/qris/service"

cancelOrderWorkflow.hooks.orderCanceled(async ({ order }, { container }) => {
  const qrisService = container.resolve<QrisModuleService>(QRIS_MODULE)
  const payment = await qrisService.getPaymentByOrder(order.id)

  if (!payment || payment.status !== "PENDING") {
    return
  }

  const updated = await qrisService.transitionPayment(payment.id, "PENDING", {
    status: "CANCELED",
    canceled_at: new Date(),
  })

  if (updated) {
    await qrisService.addHistory({
      payment_id: payment.id,
      previous_status: "PENDING",
      new_status: "CANCELED",
      actor: "system",
      reason: "Order canceled",
    })
  }
})
