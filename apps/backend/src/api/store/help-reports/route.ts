import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { serializeHelpReport } from "../../../modules/feedback/utils/serialize"
import { createHelpReportWorkflow } from "../../../workflows/feedback/feedback-workflows"
import { maybeDispatchHelpReport } from "../../../modules/agent/utils/monitoring"
import {
  getActorId,
  getCustomerProfile,
  getFeedbackService,
  getOrderOwnership,
} from "../feedback/utils"

const MAX_MESSAGE_LENGTH = 1000
const ALLOWED_SOURCES = [
  "order",
  "home",
  "footer",
  "product",
  "testimonial",
  "other",
]

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const actorId = getActorId(req)
  if (!actorId) {
    res.json({ reports: [] })
    return
  }

  const orderIdRaw = (req.query as Record<string, unknown> | undefined)
    ?.order_id
  const orderId =
    typeof orderIdRaw === "string" && orderIdRaw.trim()
      ? orderIdRaw.trim()
      : null

  const service = getFeedbackService(req)
  const reports = await service.listReportsForCustomer(actorId, orderId)

  res.json({
    reports: reports.map((report) => serializeHelpReport(report)),
  })
}

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  const body = ((req as unknown as { body?: Record<string, unknown> }).body ??
    {}) as Record<string, unknown>

  const message = String(body.message ?? "").trim()
  const orderId = String(body.order_id ?? "").trim() || null
  const sourceRaw = String(body.source ?? "").trim()
  const source = ALLOWED_SOURCES.includes(sourceRaw) ? sourceRaw : "other"

  if (message.length < 3 || message.length > MAX_MESSAGE_LENGTH) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      `Pesan laporan harus 3-${MAX_MESSAGE_LENGTH} karakter.`
    )
  }

  const actorId = getActorId(req)

  if (orderId) {
    const order = await getOrderOwnership(req, orderId)
    if (!order || (actorId && order.customer_id && actorId !== order.customer_id)) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `Order ${orderId} tidak ditemukan.`
      )
    }
  }

  const profile = await getCustomerProfile(req, actorId)
  const guestName = String(body.name ?? "").trim()
  const customerName =
    profile?.name || (guestName ? guestName.slice(0, 80) : "Guest")

  const { result } = await createHelpReportWorkflow(req.scope).run({
    input: {
      order_id: orderId,
      customer_id: actorId,
      customer_name: customerName,
      message,
      source,
    },
  })

  await maybeDispatchHelpReport(req.scope, result as never)

  res.json({
    report: serializeHelpReport(result as never),
  })
}
