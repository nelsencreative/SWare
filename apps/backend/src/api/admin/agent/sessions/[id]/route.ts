import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { deleteAgentSessionWorkflow } from "../../../../../workflows/agent/agent-workflows"
import { getAgentService } from "../../utils"

export const DELETE = async (req: MedusaRequest, res: MedusaResponse) => {
  const id = req.params.id
  const agentService = getAgentService(req)

  let session
  try {
    session = await agentService.retrieveAgentSession(id)
  } catch {
    session = null
  }
  if (!session) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      "Sesi obrolan tidak ditemukan."
    )
  }

  await deleteAgentSessionWorkflow(req.scope).run({ input: { id } })

  res.json({ success: true, deleted_session_id: id })
}
