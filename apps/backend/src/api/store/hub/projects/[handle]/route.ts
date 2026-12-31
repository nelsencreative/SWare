import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { serializeHubProject } from "../../../../../modules/hub/utils/serialize"
import { getHubService } from "../../utils"

const storeIconUrl = (slug: string) =>
  `/api/hub-asset/icon/${slug}`

const storeImageUrl = (slug: string, imageId: string) =>
  `/api/hub-asset/image/${slug}/${imageId}`

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const hubService = getHubService(req)
  const project = await hubService.getProjectBySlug(req.params.handle)

  if (!project || project.archived_at || !project.is_active) {
    res.status(404).json({ message: "Projek tidak ditemukan." })
    return
  }

  const images = await hubService.listProjectImages(project.id)

  res.json({
    project: serializeHubProject(project, images, (kind, id) =>
      kind === "icon"
        ? storeIconUrl(project.slug)
        : storeImageUrl(project.slug, id)
    ),
  })
}
