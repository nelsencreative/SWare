import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { QRIS_MODULE } from "../modules/qris/constants"
import type QrisModuleService from "../modules/qris/service"

export default async function seedQrisSettings({
  container,
}: {
  container: MedusaContainer
}) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const qrisService = container.resolve<QrisModuleService>(QRIS_MODULE)

  const settings = await qrisService.getSettings()

  logger.info(
    `QRIS settings ready (payment timeout: ${settings.payment_timeout_minutes} minutes).`
  )
}
