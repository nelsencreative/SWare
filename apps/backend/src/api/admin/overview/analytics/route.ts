import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { buildOverviewAnalytics } from "../../../../modules/agent/utils/overview-analytics"
import { FEEDBACK_MODULE } from "../../../../modules/feedback/service"
import type FeedbackModuleService from "../../../../modules/feedback/service"
import { QRIS_MODULE } from "../../../../modules/qris/constants"
import type QrisModuleService from "../../../../modules/qris/service"
import { getAgentService } from "../../agent/utils"

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const feedback = req.scope.resolve<FeedbackModuleService>(FEEDBACK_MODULE)
  const qris = req.scope.resolve<QrisModuleService>(QRIS_MODULE)
  const agentService = getAgentService(req)

  const [productGraph, orderGraph, customerGraph, settings, testimonials, reports, payments] =
    await Promise.all([
      query.graph({
        entity: "product",
        fields: [
          "id",
          "title",
          "handle",
          "status",
          "variants.id",
          "variants.title",
          "variants.manage_inventory",
          "variants.inventory_items.inventory.location_levels.available_quantity",
        ],
        pagination: { take: 500, skip: 0 },
      } as never),
      query.graph({
        entity: "order",
        fields: [
          "id",
          "display_id",
          "total",
          "currency_code",
          "status",
          "created_at",
          "customer_id",
          "items.id",
          "items.title",
          "items.quantity",
          "items.product_id",
          "items.variant_id",
          "items.total",
        ],
        pagination: { take: 500, skip: 0 },
        order: { created_at: "DESC" },
      } as never),
      query.graph({
        entity: "customer",
        fields: [
          "id",
          "email",
          "first_name",
          "last_name",
          "created_at",
        ],
        pagination: { take: 500, skip: 0 },
      } as never),
      agentService.getSettings(),
      feedback.listTestimonialsNewest(500),
      feedback.listReportsNewest(500),
      qris.listQrisPayments({}, { take: 3000 } as never),
    ])

  const analytics = buildOverviewAnalytics({
    payments: payments as never,
    orders: (orderGraph.data ?? []) as never,
    products: (productGraph.data ?? []) as never,
    customers: (customerGraph.data ?? []) as never,
    testimonials: testimonials as never,
    helpReports: reports as never,
    lowStockThreshold: settings.low_stock_threshold ?? 5,
  })

  res.json({ analytics })
}
