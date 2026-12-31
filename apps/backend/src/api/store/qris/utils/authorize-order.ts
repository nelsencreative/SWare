import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

type AuthorizedOrder = {
  id: string
  display_id?: number | string | null
  customer_id?: string | null
  status?: string | null
}

export const getAuthorizedOrder = async (
  req: MedusaRequest,
  orderId: string
): Promise<AuthorizedOrder> => {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)

  const { data } = await query.graph({
    entity: "order",
    fields: ["id", "display_id", "customer_id", "status"],
    filters: { id: orderId },
  })

  const order = data[0] as AuthorizedOrder | undefined

  if (!order) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      `Order ${orderId} was not found.`
    )
  }

  const authContext = (req as MedusaRequest & {
    auth_context?: { actor_id?: string | null }
  }).auth_context
  const actorId = authContext?.actor_id

  if (actorId && order.customer_id && actorId !== order.customer_id) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      `Order ${orderId} was not found.`
    )
  }

  return order
}
