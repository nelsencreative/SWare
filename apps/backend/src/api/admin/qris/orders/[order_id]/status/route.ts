import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { QRIS_MODULE } from "../../../../../../modules/qris/constants"
import type QrisModuleService from "../../../../../../modules/qris/service"
import { toSafeQrisPayment } from "../../../../../../modules/qris/utils/serialize"
import { expireQrisPaymentWorkflow } from "../../../../../../workflows/qris/expire-qris-payment"
import { updateQrisPaymentStatusWorkflow } from "../../../../../../workflows/qris/update-qris-payment-status"

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  const orderId = req.params.order_id
  const body = (req as MedusaRequest & {
    validatedBody: {
      status: "PENDING" | "CONFIRMED" | "COMPLETED" | "CANCELED" | "REJECTED"
      reason?: string | null
      admin_note?: string | null
    }
  }).validatedBody

  const qrisService = req.scope.resolve<QrisModuleService>(QRIS_MODULE)
  const current = await qrisService.getPaymentByOrder(orderId)

  if (!current) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      `QRIS payment for order ${orderId} was not found.`
    )
  }

  if (
    current.status === "PENDING" &&
    new Date(current.expires_at).getTime() <= Date.now()
  ) {
    await expireQrisPaymentWorkflow(req.scope).run({
      input: { order_id: orderId },
    })

    throw new MedusaError(
      MedusaError.Types.CONFLICT,
      "Payment has expired and was marked EXPIRED."
    )
  }

  const authContext = (req as unknown as {
    auth_context?: { actor_id?: string | null }
  }).auth_context

  const { result } = await updateQrisPaymentStatusWorkflow(req.scope).run({
    input: {
      order_id: orderId,
      target_status: body.status,
      actor: "admin",
      actor_id: authContext?.actor_id ?? null,
      reason: body.reason ?? null,
      admin_note: body.admin_note ?? null,
    },
  })

  const payment = await qrisService.getPaymentByOrder(orderId)
  const history = payment ? await qrisService.listHistory(payment.id) : []

  res.json({
    payment: payment ? toSafeQrisPayment(payment) : null,
    history,
    changed: (result as { changed?: boolean } | undefined)?.changed ?? false,
  })
}
