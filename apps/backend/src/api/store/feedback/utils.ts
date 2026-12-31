import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import type { MedusaRequest } from "@medusajs/framework/http"
import type FeedbackModuleService from "../../../modules/feedback/service"
import { FEEDBACK_MODULE } from "../../../modules/feedback/service"

export const getFeedbackService = (req: MedusaRequest): FeedbackModuleService =>
  req.scope.resolve<FeedbackModuleService>(FEEDBACK_MODULE)

export const getActorId = (req: MedusaRequest): string | null => {
  const authContext = (req as unknown as {
    auth_context?: { actor_id?: string | null }
  }).auth_context
  return authContext?.actor_id ?? null
}

export type CustomerProfile = {
  id: string
  name: string
  email: string | null
}

export const getCustomerProfile = async (
  req: MedusaRequest,
  customerId: string | null
): Promise<CustomerProfile | null> => {
  if (!customerId) return null
  try {
    const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
    const { data } = await query.graph({
      entity: "customer",
      fields: ["id", "email", "first_name", "last_name"],
      filters: { id: customerId },
    })
    const row = data[0] as
      | {
          id?: string
          email?: string | null
          first_name?: string | null
          last_name?: string | null
        }
      | undefined
    if (!row?.id) return null
    const fullName = [row.first_name, row.last_name]
      .filter(Boolean)
      .join(" ")
      .trim()
    return {
      id: row.id,
      name: fullName || row.email || row.id,
      email: row.email ?? null,
    }
  } catch {
    return null
  }
}

export const getOrderOwnership = async (
  req: MedusaRequest,
  orderId: string
): Promise<{ id: string; customer_id: string | null } | null> => {
  try {
    const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
    const { data } = await query.graph({
      entity: "order",
      fields: ["id", "customer_id"],
      filters: { id: orderId },
    })
    const row = data[0] as
      | { id?: string; customer_id?: string | null }
      | undefined
    if (!row?.id) return null
    return { id: row.id, customer_id: row.customer_id ?? null }
  } catch {
    return null
  }
}
