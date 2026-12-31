import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import { assertValidQrisPayload } from "../../../../modules/qris/utils/qris-payload"
import { generateQrisSvg } from "../../../../modules/qris/utils/qris-svg"
import type QrisModuleService from "../../../../modules/qris/service"
import { updateQrisSettingsWorkflow } from "../../../../workflows/qris/update-qris-settings"

const serializeSettings = (settings: {
  id: string
  payment_timeout_minutes: number
  default_qris_payload: string
  updated_at?: Date | string | null
}) => ({
  id: settings.id,
  payment_timeout_minutes: settings.payment_timeout_minutes,
  default_qris_payload: settings.default_qris_payload,
  updated_at: settings.updated_at ?? null,
})

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const qrisService = req.scope.resolve<QrisModuleService>("qris")
  const settings = await qrisService.getSettings()

  res.json({
    settings: serializeSettings(settings),
    preview_svg: generateQrisSvg(settings.default_qris_payload),
  })
}

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  const body = (req as MedusaRequest & {
    validatedBody: {
      payment_timeout_minutes: number
      default_qris_payload: string
    }
  }).validatedBody

  const logger = req.scope.resolve(ContainerRegistrationKeys.LOGGER)

  assertValidQrisPayload(body.default_qris_payload)

  if (
    !Number.isInteger(body.payment_timeout_minutes) ||
    body.payment_timeout_minutes < 1 ||
    body.payment_timeout_minutes > 1440
  ) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Payment timeout must be a positive integer between 1 and 1440 minutes."
    )
  }

  const { result: settings } = await updateQrisSettingsWorkflow(req.scope).run({
    input: {
      payment_timeout_minutes: body.payment_timeout_minutes,
      default_qris_payload: body.default_qris_payload,
    },
  })

  logger.info(
    `QRIS settings updated: timeout=${settings.payment_timeout_minutes}m`
  )

  res.json({
    settings: serializeSettings(settings),
    preview_svg: generateQrisSvg(settings.default_qris_payload),
  })
}
