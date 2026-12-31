import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { syncTelegramSnapshot } from "../modules/agent/utils/telegram-sync"

export default async function telegramSnapshotSyncJob(container: MedusaContainer) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  try {
    const result = await syncTelegramSnapshot(container)
    if (result.error) {
      logger.warn(`Telegram snapshot sync failed: ${result.error}`)
    }
  } catch (error) {
    logger.error(
      `Telegram snapshot sync job failed: ${
        error instanceof Error ? error.message : String(error)
      }`
    )
  }
}

export const config = {
  name: "telegram-snapshot-sync",
  schedule: "*/5 * * * *",
}
