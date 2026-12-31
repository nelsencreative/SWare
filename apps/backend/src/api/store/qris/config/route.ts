import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import {
  MANUAL_PAYMENT_PROVIDER_ID,
  QRIS_MODULE,
} from "../../../../modules/qris/constants"
import type QrisModuleService from "../../../../modules/qris/service"

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const qrisService = req.scope.resolve<QrisModuleService>(QRIS_MODULE)
  const settings = await qrisService.getSettings()

  res.json({
    payment_timeout_minutes: settings.payment_timeout_minutes,
    payment_provider_id: MANUAL_PAYMENT_PROVIDER_ID,
    payment_method_name: "QRIS",
  })
}
