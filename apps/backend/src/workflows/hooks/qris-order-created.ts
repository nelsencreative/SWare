import { completeCartWorkflow } from "@medusajs/medusa/core-flows"
import type { MedusaContainer } from "@medusajs/framework/types"
import { createQrisPaymentForOrder } from "../../modules/qris/utils/create-qris-payment"

type OrderCreatedHook = {
  orderCreated: (
    handler: (
      input: { order_id: string; cart_id: string },
      context: { container: MedusaContainer }
    ) => Promise<void>
  ) => void
}

const hooks = completeCartWorkflow.hooks as unknown as OrderCreatedHook

hooks.orderCreated(async ({ order_id, cart_id }, { container }) => {
  await createQrisPaymentForOrder(container, { order_id, cart_id })
})
