import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { QRIS_MODULE } from "../../../../../modules/qris/constants"
import type QrisModuleService from "../../../../../modules/qris/service"
import { toSafeQrisPayment } from "../../../../../modules/qris/utils/serialize"
import { generateQrisSvg } from "../../../../../modules/qris/utils/qris-svg"
import { expireQrisPaymentWorkflow } from "../../../../../workflows/qris/expire-qris-payment"
import { getAuthorizedOrder } from "../../utils/authorize-order"

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const orderId = req.params.order_id

  await getAuthorizedOrder(req, orderId)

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
    res.json({ payment: null })
    return
  }

  res.json({
    payment: {
      ...toSafeQrisPayment(payment),
      qr_svg:
        payment.status === "PENDING"
          ? generateQrisSvg(payment.raw_payload_snapshot)
          : null,
    },
  })
}
