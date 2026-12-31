import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import type { MedusaRequest } from "@medusajs/framework/http"
import type { CloudActor } from "../../modules/cloud/service"

export const getAdminActor = async (
  req: MedusaRequest
): Promise<CloudActor> => {
  const authContext = (req as unknown as {
    auth_context?: { actor_id?: string | null }
  }).auth_context
  const actorId = authContext?.actor_id ?? null

  if (!actorId) {
    return { actor_id: null, actor_name: "Admin" }
  }

  try {
    const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
    const { data } = await query.graph({
      entity: "user",
      fields: ["id", "email", "first_name", "last_name"],
      filters: { id: actorId },
    })
    const user = data[0] as
      | {
          email?: string | null
          first_name?: string | null
          last_name?: string | null
        }
      | undefined
    const fullName = [user?.first_name, user?.last_name]
      .filter(Boolean)
      .join(" ")
      .trim()

    return {
      actor_id: actorId,
      actor_name: fullName || user?.email || actorId,
    }
  } catch {
    return { actor_id: actorId, actor_name: actorId }
  }
}
