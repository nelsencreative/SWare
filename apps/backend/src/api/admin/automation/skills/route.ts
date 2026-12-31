import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { serializeAgentSkill } from "../../../../modules/agent/utils/serialize"
import { createAgentSkillWorkflow } from "../../../../workflows/agent/agent-workflows"
import {
  getAgentService,
  normalizeSkillName,
  parseBoolean,
  parseOptionalText,
  parseSkillContent,
  parseSkillDescription,
  parseSkillTitle,
  readJsonBody,
} from "../../agent/utils"

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const agentService = getAgentService(req)
  const skills = await agentService.listSkillsOrdered()
  res.json({ skills: skills.map((skill) => serializeAgentSkill(skill)) })
}

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  const body = readJsonBody(req)
  const name = normalizeSkillName(body.name)
  const title = parseSkillTitle(body.title ?? name)
  const description = parseSkillDescription(
    parseOptionalText(body.description) ?? ""
  )
  const content = parseSkillContent(body.content)
  const isActive = parseBoolean(body.is_active, true)

  const agentService = getAgentService(req)
  const existing = await agentService.listSkillsOrdered()
  const nextOrder =
    existing.reduce((max, skill) => Math.max(max, Number(skill.sort_order ?? 0)), -1) +
    1

  const { result } = await createAgentSkillWorkflow(req.scope).run({
    input: {
      name,
      title,
      description,
      content,
      sort_order: nextOrder,
      is_active: isActive,
    },
  })

  const created = await agentService.retrieveAgentSkill(
    (result as unknown as { id: string }).id
  )
  res.json({ skill: serializeAgentSkill(created as never) })
}
