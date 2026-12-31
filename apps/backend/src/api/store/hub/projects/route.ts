import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { serializeHubProject } from "../../../../modules/hub/utils/serialize"
import { getHubService } from "../utils"

const storeIconUrl = (slug: string) =>
  `/api/hub-asset/icon/${slug}`

const storeImageUrl = (slug: string, imageId: string) =>
  `/api/hub-asset/image/${slug}/${imageId}`

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const hubService = getHubService(req)
  const projects = await hubService.listActiveProjects()
  const images = await hubService.listImagesForProjects(
    projects.map((project) => project.id)
  )

  res.json({
    projects: projects
      .filter((project) => project.is_active)
      .map((project) =>
        serializeHubProject(project, images[project.id] ?? [], (kind, id) =>
          kind === "icon"
            ? storeIconUrl(project.slug)
            : storeImageUrl(project.slug, id)
        )
      ),
  })
}
