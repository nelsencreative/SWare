import type { MedusaRequest } from "@medusajs/framework/http"
import type { MedusaResponse } from "@medusajs/framework/http"
import { HUB_MODULE } from "../../../modules/hub/service"
import type HubModuleService from "../../../modules/hub/service"
import { readStorageFile } from "../../../lib/storage"

export const getHubService = (req: MedusaRequest): HubModuleService =>
  req.scope.resolve<HubModuleService>(HUB_MODULE)

export const streamAsset = async (
  res: MedusaResponse,
  key: string | null | undefined,
  mime: string | null | undefined
) => {
  if (!key) {
    res.status(404).json({ message: "Aset tidak ditemukan." })
    return
  }
  try {
    const buffer = await readStorageFile(key)
    res.setHeader("Content-Type", mime || "application/octet-stream")
    res.setHeader("Cache-Control", "public, max-age=300")
    res.send(buffer)
  } catch {
    res.status(404).json({ message: "Aset tidak ditemukan." })
  }
}
