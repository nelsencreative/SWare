import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { scanStockMonitoring } from "../modules/agent/utils/monitoring"

export default async function stockMonitoringJob(container: MedusaContainer) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  try {
    const result = await scanStockMonitoring(container)
    if (result.created > 0 || result.skipped > 0) {
      logger.info(
        `Stock monitoring scan: ${result.created} laporan dibuat, ${result.skipped} dilewati dari ${result.events} event.`
      )
    }
  } catch (error) {
    logger.error(
      `Stock monitoring job failed: ${
        error instanceof Error ? error.message : String(error)
      }`
    )
  }
}

export const config = {
  name: "stock-monitoring",
  schedule: "*/15 * * * *",
}
