import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { getHubService, streamAsset } from "../../../../utils"

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const hubService = getHubService(req)
  const project = await hubService.getProjectBySlug(req.params.handle)

  if (!project || project.archived_at || !project.is_active) {
    res.status(404).json({ message: "Image tidak ditemukan." })
    return
  }

  const images = await hubService.listProjectImages(project.id)
  const image = images.find((item) => item.id === req.params.imageId)

  if (!image) {
    res.status(404).json({ message: "Image tidak ditemukan." })
    return
  }

  await streamAsset(res, image.storage_key, image.mime_type)
}
