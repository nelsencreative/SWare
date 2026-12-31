import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { QRIS_MODULE } from "../../../../../../modules/qris/constants"
import type QrisModuleService from "../../../../../../modules/qris/service"
import { toSafeQrisPayment } from "../../../../../../modules/qris/utils/serialize"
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

  if (payment.status !== "PENDING") {
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      "Pembayaran tidak dapat dikonfirmasi pada status ini."
    )
  }

  if (payment.payment_confirmation_at) {
    res.json({ payment: toSafeQrisPayment(payment), already_confirmed: true })
    return
  }

  if (!payment.payment_proof_key) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Upload bukti transfer terlebih dahulu sebelum konfirmasi pembayaran."
    )
  }

  const { payment: updated, alreadyConfirmed } =
    await qrisService.confirmPaymentByCustomer(payment.id)

  if (!updated) {
    throw new MedusaError(
      MedusaError.Types.CONFLICT,
      "Gagal mengonfirmasi pembayaran."
    )
  }

  res.json({
    payment: toSafeQrisPayment(updated),
    already_confirmed: alreadyConfirmed,
  })
}
