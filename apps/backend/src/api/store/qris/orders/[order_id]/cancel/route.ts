import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { QRIS_MODULE } from "../../../../../../modules/qris/constants"
import type QrisModuleService from "../../../../../../modules/qris/service"
import { expireQrisPaymentWorkflow } from "../../../../../../workflows/qris/expire-qris-payment"
import { updateQrisPaymentStatusWorkflow } from "../../../../../../workflows/qris/update-qris-payment-status"
import { getAuthorizedOrder } from "../../../utils/authorize-order"

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  const orderId = req.params.order_id

  await getAuthorizedOrder(req, orderId)

  const qrisService = req.scope.resolve<QrisModuleService>(QRIS_MODULE)
  const payment = await qrisService.getPaymentByOrder(orderId)

  if (!payment) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      `QRIS payment for order ${orderId} was not found.`
    )
  }

  if (
    payment.status === "PENDING" &&
    new Date(payment.expires_at).getTime() <= Date.now()
  ) {
    await expireQrisPaymentWorkflow(req.scope).run({
      input: { order_id: orderId },
    })

    throw new MedusaError(
      MedusaError.Types.CONFLICT,
      "Payment has expired."
    )
  }

  const authContext = (req as MedusaRequest & {
    auth_context?: { actor_id?: string | null }
  }).auth_context

  await updateQrisPaymentStatusWorkflow(req.scope).run({
    input: {
      order_id: orderId,
      target_status: "CANCELED",
      actor: "customer",
      actor_id: authContext?.actor_id ?? null,
      reason: "Canceled by customer",
    },
  })

  const updated = await qrisService.getPaymentByOrder(orderId)

  res.json({ payment: updated })
}
