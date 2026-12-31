import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { serializeAgentSkill } from "../../../../../modules/agent/utils/serialize"
import {
  deleteAgentSkillWorkflow,
  updateAgentSkillWorkflow,
} from "../../../../../workflows/agent/agent-workflows"
import {
  getAgentService,
  normalizeSkillName,
  parseBoolean,
  parseSkillContent,
  parseSkillDescription,
  parseSkillTitle,
  readJsonBody,
} from "../../../agent/utils"

const ensureSkill = async (req: MedusaRequest, id: string) => {
  const agentService = getAgentService(req)
  try {
    return await agentService.retrieveAgentSkill(id)
  } catch {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      "Skill tidak ditemukan."
    )
  }
}

const has = (body: Record<string, unknown>, key: string) =>
  Object.prototype.hasOwnProperty.call(body, key)

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  const id = req.params.id
  const existing = await ensureSkill(req, id)
  const agentService = getAgentService(req)
  const body = readJsonBody(req)
  const changes: {
    name?: string
    title?: string
    description?: string | null
    content?: string
    is_active?: boolean
  } = {}

  if (has(body, "name")) {
    const name = normalizeSkillName(body.name)
    if (name !== existing.name) {
      const clash = await agentService.findSkillByName(name)
      if (clash && clash.id !== id) {
        throw new MedusaError(
          MedusaError.Types.CONFLICT,
          `Skill "${name}" sudah ada.`
        )
      }
      changes.name = name
    }
  }
  if (has(body, "title")) {
    changes.title = parseSkillTitle(body.title)
  }
  if (has(body, "description")) {
    changes.description = parseSkillDescription(body.description)
  }
  if (has(body, "content")) {
    changes.content = parseSkillContent(body.content)
  }
  if (has(body, "is_active")) {
    changes.is_active = parseBoolean(body.is_active, existing.is_active)
  }

  if (Object.keys(changes).length) {
    await updateAgentSkillWorkflow(req.scope).run({
      input: { id, changes },
    })
  }

  const updated = await agentService.retrieveAgentSkill(id)
  res.json({ skill: serializeAgentSkill(updated as never) })
}

export const DELETE = async (req: MedusaRequest, res: MedusaResponse) => {
  const id = req.params.id
  await ensureSkill(req, id)
  await deleteAgentSkillWorkflow(req.scope).run({ input: { id } })
  res.json({ success: true })
}
