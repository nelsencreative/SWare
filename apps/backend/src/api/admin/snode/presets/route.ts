import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import type SNodeModuleService from "../../../../modules/snode/service"
import type { SNodePresetRecord } from "../../../../modules/snode/service"
import {
  serializeSNodePreset,
} from "../../../../modules/snode/utils/serialize"
import {
  getSNodeService,
  parseSNodePresetBody,
  readSNodeBody,
} from "../utils"

const assertUniquePresetName = async (
  service: SNodeModuleService,
  name: string,
  ignoreId?: string
) => {
  const existing = (await service.listSNodePresets()) as SNodePresetRecord[]
  const duplicate = existing.find(
    (preset) =>
      preset.id !== ignoreId &&
      preset.name.trim().toLowerCase() === name.trim().toLowerCase()
  )
  if (duplicate) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      `Nama preset "${name}" sudah dipakai.`
    )
  }
}

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const service = getSNodeService(req)
  const presets = (await service.listSNodePresets()) as SNodePresetRecord[]
  const sorted = [...presets].sort((a, b) =>
    a.name.localeCompare(b.name, "id")
  )
  res.json({ presets: sorted.map(serializeSNodePreset) })
}

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  const service = getSNodeService(req)
  const body = readSNodeBody(req)
  const input = parseSNodePresetBody(body)
  if (input.name) {
    await assertUniquePresetName(service, input.name)
  }
  const created = (await service.createSNodePresets(
    input as never
  )) as SNodePresetRecord
  res.status(201).json({ preset: serializeSNodePreset(created) })
}
