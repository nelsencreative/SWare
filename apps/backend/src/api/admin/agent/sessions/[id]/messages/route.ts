import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { runAgentChat } from "../../../../../../modules/agent/utils/chat"
import { serializeAgentMessage } from "../../../../../../modules/agent/utils/serialize"
import { getAgentService, readJsonBody } from "../../../utils"

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const sessionId = req.params.id
  const agentService = getAgentService(req)

  let session
  try {
    session = await agentService.retrieveAgentSession(sessionId)
  } catch {
    session = null
  }
  if (!session) {
    res.status(404).json({ message: "Sesi obrolan tidak ditemukan." })
    return
  }

  const messages = await agentService.listMessagesBySession(sessionId)

  res.json({
    session_id: sessionId,
    messages: messages.map((message) => serializeAgentMessage(message)),
  })
}

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  const sessionId = req.params.id
  const body = readJsonBody(req)
  const content = String(body.content ?? "")

  try {
    const result = await runAgentChat(req.scope, sessionId, content)
    res.json(result)
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal memproses pesan."
    if (error instanceof MedusaError) {
      const status =
        error.type === MedusaError.Types.NOT_FOUND
          ? 404
          : error.type === MedusaError.Types.UNAUTHORIZED
            ? 401
            : error.type === MedusaError.Types.INVALID_DATA
              ? 400
              : 502
      res.status(status).json({ message })
      return
    }
    res.status(502).json({ message })
  }
}
