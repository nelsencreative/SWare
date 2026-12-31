import { MedusaService } from "@medusajs/framework/utils"
import { HubProject, HubProjectImage } from "./models"

export const HUB_MODULE = "hub"

export type HubProjectRecord = {
  id: string
  name: string
  slug: string
  tagline: string
  description: string
  status: string
  platform: string | null
  release_label: string | null
  release_date: Date | string | null
  link_url: string | null
  link_name: string | null
  features: string[] | null
  sort_order: number
  is_active: boolean
  icon_storage_key: string | null
  icon_file_name: string | null
  icon_mime_type: string | null
  archived_at: Date | string | null
  created_at?: Date | string
  updated_at?: Date | string
}

export type HubProjectImageRecord = {
  id: string
  project_id: string
  storage_key: string
  file_name: string
  mime_type: string
  size: number
  sort_order: number
  created_at?: Date | string
  updated_at?: Date | string
}

type HubProjectImageInput = {
  storage_key: string
  file_name: string
  mime_type: string
  size: number
}

type HubProjectCreateInput = {
  name: string
  slug: string
  tagline: string
  description: string
  status: string
  platform?: string | null
  release_label?: string | null
  release_date?: Date | null
  link_url?: string | null
  link_name?: string | null
  features?: string[]
  sort_order?: number
  is_active?: boolean
  icon_storage_key?: string | null
  icon_file_name?: string | null
  icon_mime_type?: string | null
}

type HubProjectUpdateInput = Partial<HubProjectCreateInput> & {
  archived_at?: Date | null
}

class HubModuleService extends MedusaService({
  HubProject,
  HubProjectImage,
}) {
  async listActiveProjects() {
    const projects = (await this.listHubProjects({}, {
      order: { sort_order: "ASC", created_at: "ASC" },
    })) as HubProjectRecord[]
    return projects.filter((project) => !project.archived_at)
  }

  async getProject(projectId: string) {
    const [project] = await this.listHubProjects({ id: projectId })
    return (project as HubProjectRecord | undefined) ?? null
  }

  async getProjectBySlug(slug: string) {
    const [project] = await this.listHubProjects({ slug })
    return (project as HubProjectRecord | undefined) ?? null
  }

  async listProjectImages(projectId: string) {
    return (await this.listHubProjectImages(
      { project_id: projectId },
      { order: { sort_order: "ASC", created_at: "ASC" } }
    )) as HubProjectImageRecord[]
  }

  async listImagesForProjects(projectIds: string[]) {
    if (!projectIds.length) {
      return {} as Record<string, HubProjectImageRecord[]>
    }
    const images = (await this.listHubProjectImages(
      { project_id: projectIds },
      { order: { sort_order: "ASC", created_at: "ASC" } }
    )) as HubProjectImageRecord[]
    return images.reduce<Record<string, HubProjectImageRecord[]>>(
      (acc, image) => {
        acc[image.project_id] = acc[image.project_id] ?? []
        acc[image.project_id].push(image)
        return acc
      },
      {}
    )
  }

  async createProject(data: HubProjectCreateInput, images: HubProjectImageInput[]) {
    const project = (await this.createHubProjects(
      data as never
    )) as HubProjectRecord
    await this.replaceImages(project.id, images)
    return project
  }

  async updateProject(
    projectId: string,
    data: HubProjectUpdateInput,
    newImages: HubProjectImageInput[] = []
  ) {
    if (Object.keys(data).length) {
      await this.updateHubProjects({
        id: projectId,
        ...data,
      } as never)
    }
    if (newImages.length) {
      await this.appendImages(projectId, newImages)
    }
    return this.getProject(projectId)
  }

  async appendImages(projectId: string, images: HubProjectImageInput[]) {
    const existing = await this.listProjectImages(projectId)
    const start = existing.reduce(
      (max, image) => Math.max(max, Number(image.sort_order ?? 0)),
      -1
    ) + 1
    await this.createHubProjectImages(
      images.map((image, index) => ({
        project_id: projectId,
        storage_key: image.storage_key,
        file_name: image.file_name,
        mime_type: image.mime_type,
        size: image.size,
        sort_order: start + index,
      }))
    )
  }

  async deleteProjectImage(projectId: string, imageId: string) {
    const [image] = await this.listHubProjectImages({
      id: imageId,
      project_id: projectId,
    })
    if (!image) {
      return null
    }
    await this.deleteHubProjectImages([imageId])
    return image as HubProjectImageRecord
  }

  async archiveProject(projectId: string) {
    await this.softDeleteHubProjects([projectId])
  }

  async restoreProject(projectId: string) {
    await this.restoreHubProjects([projectId])
  }

  async replaceImages(projectId: string, images: HubProjectImageInput[]) {
    const existing = await this.listProjectImages(projectId)
    if (existing.length) {
      await this.deleteHubProjectImages(existing.map((image) => image.id))
    }
    if (!images.length) {
      return
    }
    await this.createHubProjectImages(
      images.map((image, index) => ({
        project_id: projectId,
        storage_key: image.storage_key,
        file_name: image.file_name,
        mime_type: image.mime_type,
        size: image.size,
        sort_order: index,
      }))
    )
  }
}

export default HubModuleService
