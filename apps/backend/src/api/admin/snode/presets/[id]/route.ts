import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import type SNodeModuleService from "../../../../../modules/snode/service"
import type { SNodePresetRecord } from "../../../../../modules/snode/service"
import { serializeSNodePreset } from "../../../../../modules/snode/utils/serialize"
import {
  getSNodeService,
  parseSNodePresetBody,
  readSNodeBody,
} from "../../utils"

const getPresetOrThrow = async (
  service: SNodeModuleService,
  id: string
): Promise<SNodePresetRecord> => {
  const presets = (await service.listSNodePresets()) as SNodePresetRecord[]
  const preset = presets.find((item) => item.id === id)
  if (!preset) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      "Preset tidak ditemukan."
    )
  }
  return preset
}

export const PATCH = async (req: MedusaRequest, res: MedusaResponse) => {
  const service = getSNodeService(req)
  const id = String((req.params as Record<string, string>).id ?? "")
  const existing = await getPresetOrThrow(service, id)
  const body = readSNodeBody(req)
  const changes = parseSNodePresetBody(body, { partial: true })

  if (changes.name) {
    const presets = (await service.listSNodePresets()) as SNodePresetRecord[]
    const duplicate = presets.find(
      (preset) =>
        preset.id !== id &&
        preset.name.trim().toLowerCase() === changes.name!.trim().toLowerCase()
    )
    if (duplicate) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        `Nama preset "${changes.name}" sudah dipakai.`
      )
    }
  }

  const updated = (await service.updateSNodePresets({
    id: existing.id,
    ...changes,
  } as never)) as SNodePresetRecord
  res.json({ preset: serializeSNodePreset(updated) })
}

export const DELETE = async (req: MedusaRequest, res: MedusaResponse) => {
  const service = getSNodeService(req)
  const id = String((req.params as Record<string, string>).id ?? "")
  await getPresetOrThrow(service, id)
  await service.deleteSNodePresets([id])
  res.status(204).send()
}
