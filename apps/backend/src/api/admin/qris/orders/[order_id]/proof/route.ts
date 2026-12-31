import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { QRIS_MODULE } from "../../../../../../modules/qris/constants"
import type QrisModuleService from "../../../../../../modules/qris/service"
import { createStorageReadStream } from "../../../../../../lib/storage"

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const orderId = req.params.order_id
  const qrisService = req.scope.resolve<QrisModuleService>(QRIS_MODULE)
  const payment = await qrisService.getPaymentByOrder(orderId)

  if (!payment?.payment_proof_key) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      "Bukti transfer tidak ditemukan."
    )
  }

  res.setHeader(
    "Content-Type",
    payment.payment_proof_mime || "application/octet-stream"
  )
  res.setHeader("Content-Disposition", "inline")
  res.setHeader("Cache-Control", "private, no-store")

  const stream = createStorageReadStream(payment.payment_proof_key)
  stream.on("error", () => {
    if (!res.headersSent) {
      res.status(404).json({ message: "Bukti transfer tidak ditemukan." })
    } else {
      res.end()
    }
  })
  stream.pipe(res)
}
