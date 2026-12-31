import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { QRIS_MODULE } from "../modules/qris/constants"
import type QrisModuleService from "../modules/qris/service"
import { expireQrisPaymentWorkflow } from "../workflows/qris/expire-qris-payment"

export default async function expireQrisPaymentsJob(
  container: MedusaContainer
) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const qrisService = container.resolve<QrisModuleService>(QRIS_MODULE)

  const overdue = await qrisService.listQrisPayments(
    {
      status: "PENDING",
      expires_at: { $lte: new Date() },
    } as Parameters<QrisModuleService["listQrisPayments"]>[0],
    { take: 100 }
  )

  for (const payment of overdue) {
    try {
      await expireQrisPaymentWorkflow(container).run({
        input: { order_id: payment.order_id },
      })
    } catch (error) {
      logger.error(
        `Failed to expire QRIS payment for order ${payment.order_id}: ${
          error instanceof Error ? error.message : String(error)
        }`
      )
    }
  }
}

export const config = {
  name: "expire-qris-payments",
  schedule: "* * * * *",
}
