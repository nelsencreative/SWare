import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { QRIS_MODULE } from "../../../../../modules/qris/constants"
import type QrisModuleService from "../../../../../modules/qris/service"
import { toSafeQrisPayment } from "../../../../../modules/qris/utils/serialize"
import { expireQrisPaymentWorkflow } from "../../../../../workflows/qris/expire-qris-payment"

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const orderId = req.params.order_id
  const qrisService = req.scope.resolve<QrisModuleService>(QRIS_MODULE)

  let payment = await qrisService.getPaymentByOrder(orderId)

  if (
    payment &&
    payment.status === "PENDING" &&
    new Date(payment.expires_at).getTime() <= Date.now()
  ) {
    await expireQrisPaymentWorkflow(req.scope).run({
      input: { order_id: orderId },
    })
    payment = await qrisService.getPaymentByOrder(orderId)
  }

  if (!payment) {
    res.json({ payment: null, history: [] })
    return
  }

  const history = await qrisService.listHistory(payment.id)

  res.json({
    payment: toSafeQrisPayment(payment),
    history,
  })
}
