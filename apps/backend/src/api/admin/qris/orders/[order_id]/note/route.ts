import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { QRIS_MODULE } from "../../../../../../modules/qris/constants"
import type QrisModuleService from "../../../../../../modules/qris/service"
import { toSafeQrisPayment } from "../../../../../../modules/qris/utils/serialize"
import { updateQrisPaymentNoteWorkflow } from "../../../../../../workflows/qris/update-qris-payment-note"

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  const orderId = req.params.order_id
  const body = (req as MedusaRequest & {
    validatedBody: { note: string | null }
  }).validatedBody

  const qrisService = req.scope.resolve<QrisModuleService>(QRIS_MODULE)
  const payment = await qrisService.getPaymentByOrder(orderId)

  if (!payment) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      `QRIS payment for order ${orderId} was not found.`
    )
  }

  const { result } = await updateQrisPaymentNoteWorkflow(req.scope).run({
    input: { order_id: orderId, note: body.note ?? null },
  })

  const updated = await qrisService.getPaymentByOrder(orderId)
  const history = updated ? await qrisService.listHistory(updated.id) : []

  res.json({
    payment: updated ? toSafeQrisPayment(updated) : null,
    history,
    changed: (result as { changed?: boolean } | undefined)?.changed ?? false,
  })
}
