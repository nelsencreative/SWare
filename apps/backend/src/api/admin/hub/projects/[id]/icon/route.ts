import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { getHubService, streamHubMedia } from "../../../utils"

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const hubService = getHubService(req)
  const project = await hubService.getProject(req.params.id)

  if (!project || project.archived_at) {
    res.status(404).json({ message: "Icon tidak ditemukan." })
    return
  }

  await streamHubMedia(res, project.icon_storage_key, project.icon_mime_type)
}