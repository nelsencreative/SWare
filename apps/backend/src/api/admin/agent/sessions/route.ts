import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { serializeAgentSession } from "../../../../modules/agent/utils/serialize"
import { createAgentSessionWorkflow } from "../../../../workflows/agent/agent-workflows"
import { getAgentService, readJsonBody } from "../utils"

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const agentService = getAgentService(req)
  const sessions = await agentService.listSessionsNewest()
  const limited = sessions.slice(0, 40)
  const rows = await Promise.all(
    limited.map(async (session) => {
      const messages = await agentService.listMessagesBySession(session.id)
      return serializeAgentSession(session, {
        message_count: messages.length,
        last_message: messages.length
          ? messages[messages.length - 1].content.slice(0, 120)
          : null,
      })
    })
  )

  res.json({ sessions: rows })
}

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  const body = readJsonBody(req)
  const rawTitle = String(body.title ?? "").trim()
  const agentService = getAgentService(req)
  const existing = await agentService.listSessionsNewest()
  const title =
    rawTitle ||
    `Sesi ${existing.length + 1}`

  if (title.length > 80) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Judul sesi maksimal 80 karakter."
    )
  }

  const { result } = await createAgentSessionWorkflow(req.scope).run({
    input: { title },
  })

  const created = await agentService.retrieveAgentSession(
    (result as unknown as { id: string }).id
  )

  res.json({
    session: serializeAgentSession(created as never, {
      message_count: 0,
      last_message: null,
    }),
  })
}
