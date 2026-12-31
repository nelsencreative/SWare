import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { getHubService, streamAsset } from "../../../utils"

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const hubService = getHubService(req)
  const project = await hubService.getProjectBySlug(req.params.handle)

  if (!project || project.archived_at || !project.is_active) {
    res.status(404).json({ message: "Icon tidak ditemukan." })
    return
  }

  await streamAsset(res, project.icon_storage_key, project.icon_mime_type)
}