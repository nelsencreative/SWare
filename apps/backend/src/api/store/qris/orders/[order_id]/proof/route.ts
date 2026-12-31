import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { QRIS_MODULE } from "../../../../../../modules/qris/constants"
import type QrisModuleService from "../../../../../../modules/qris/service"
import { toSafeQrisPayment } from "../../../../../../modules/qris/utils/serialize"
import {
  validatePaymentProofFile,
  type UploadedFileLike,
} from "../../../../../../lib/file-validation"
import {
  STORAGE_BUCKETS,
  createStorageReadStream,
  deleteStorageFile,
  saveBufferToStorage,
} from "../../../../../../lib/storage"
import { getAuthorizedOrder } from "../../../utils/authorize-order"
import { updateQrisPaymentProofWorkflow } from "../../../../../../workflows/qris/update-qris-payment-proof"

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const orderId = req.params.order_id
  await getAuthorizedOrder(req, orderId)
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
      "Bukti transfer hanya dapat diunggah saat pembayaran masih pending."
    )
  }

  if (payment.payment_confirmation_at) {
    throw new MedusaError(
      MedusaError.Types.CONFLICT,
      "Pembayaran sudah dikonfirmasi. Bukti transfer tidak dapat diubah."
    )
  }

  const file = (req as MedusaRequest & { file?: UploadedFileLike }).file
  const validation = validatePaymentProofFile(file)

  if (!validation.ok) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, validation.error)
  }

  const uploaded = file as UploadedFileLike
  const newKey = await saveBufferToStorage(
    STORAGE_BUCKETS.paymentProofs,
    uploaded.buffer,
    validation.extension
  )
  const previousKey = payment.payment_proof_key

  try {
    const { result } = await updateQrisPaymentProofWorkflow(req.scope).run({
      input: {
        payment_id: payment.id,
        data: {
          payment_proof_key: newKey,
          payment_proof_name: uploaded.originalname.slice(0, 255),
          payment_proof_mime: validation.mimeType,
          payment_proof_size: uploaded.size || uploaded.buffer.length,
          payment_proof_uploaded_at: new Date(),
        },
      },
    })

    if (previousKey && previousKey !== newKey) {
      await deleteStorageFile(previousKey).catch(() => undefined)
    }

    res.json({
      payment: result
        ? toSafeQrisPayment(result as Parameters<typeof toSafeQrisPayment>[0])
        : null,
    })
  } catch (error) {
    await deleteStorageFile(newKey).catch(() => undefined)
    throw error
  }
}

export const DELETE = async (req: MedusaRequest, res: MedusaResponse) => {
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
      "Bukti transfer tidak dapat dihapus pada status pembayaran ini."
    )
  }

  if (payment.payment_confirmation_at) {
    throw new MedusaError(
      MedusaError.Types.CONFLICT,
      "Pembayaran sudah dikonfirmasi. Bukti transfer tidak dapat dihapus."
    )
  }

  const previousKey = payment.payment_proof_key
  const { result: updated } = await updateQrisPaymentProofWorkflow(
    req.scope
  ).run({
    input: {
      payment_id: payment.id,
      data: {
        payment_proof_key: null,
        payment_proof_name: null,
        payment_proof_mime: null,
        payment_proof_size: null,
        payment_proof_uploaded_at: null,
      },
    },
  })

  if (previousKey) {
    await deleteStorageFile(previousKey).catch(() => undefined)
  }

  res.json({
    payment: updated
      ? toSafeQrisPayment(updated as Parameters<typeof toSafeQrisPayment>[0])
      : null,
  })
}
