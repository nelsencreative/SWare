import { MedusaError } from "@medusajs/framework/utils"
import {
  createStep,
  createWorkflow,
  StepResponse,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { acquireLockStep, releaseLockStep } from "@medusajs/medusa/core-flows"
import HubModuleService, { HUB_MODULE } from "../../modules/hub/service"

type HubImageInput = {
  storage_key: string
  file_name: string
  mime_type: string
  size: number
}

type CreateHubProjectInput = {
  data: {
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
  images: HubImageInput[]
}

const createHubProjectStep = createStep(
  "create-hub-project",
  async (input: CreateHubProjectInput, { container }) => {
    const hubService = container.resolve<HubModuleService>(HUB_MODULE)
    const project = await hubService.createProject(input.data, input.images)
    return new StepResponse(project, project.id)
  },
  async (projectId: string | undefined, { container }) => {
    if (!projectId) return
    const hubService = container.resolve<HubModuleService>(HUB_MODULE)
    await hubService.archiveProject(projectId)
  }
)

export const createHubProjectWorkflow = createWorkflow(
  "create-hub-project",
  (input: CreateHubProjectInput) => {
    const project = createHubProjectStep(input)
    return new WorkflowResponse(project)
  }
)

type UpdateHubProjectInput = {
  project_id: string
  data: Record<string, unknown>
  images: HubImageInput[]
}

const updateHubProjectStep = createStep(
  "update-hub-project",
  async (input: UpdateHubProjectInput, { container }) => {
    const hubService = container.resolve<HubModuleService>(HUB_MODULE)
    const before = await hubService.getProject(input.project_id)
    if (!before || before.archived_at) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        "SWare Hub project tidak ditemukan."
      )
    }
    const project = await hubService.updateProject(
      input.project_id,
      input.data as never,
      input.images
    )
    return new StepResponse(project, {
      project_id: input.project_id,
      before: {
        name: before.name,
        slug: before.slug,
        tagline: before.tagline,
        description: before.description,
        status: before.status,
        platform: before.platform,
        release_label: before.release_label,
        release_date: before.release_date,
        link_url: before.link_url,
        link_name: before.link_name,
        features: before.features,
        sort_order: before.sort_order,
        is_active: before.is_active,
        icon_storage_key: before.icon_storage_key,
        icon_file_name: before.icon_file_name,
        icon_mime_type: before.icon_mime_type,
      },
    })
  },
  async (
    compensation:
      | { project_id: string; before: Record<string, unknown> }
      | undefined,
    { container }
  ) => {
    if (!compensation) return
    const hubService = container.resolve<HubModuleService>(HUB_MODULE)
    await hubService.updateProject(
      compensation.project_id,
      compensation.before as never,
      []
    )
  }
)

export const updateHubProjectWorkflow = createWorkflow(
  "update-hub-project",
  (input: UpdateHubProjectInput) => {
    const lockKey = transform({ input }, (data) => {
      return `hub-project-${data.input.project_id}`
    })
    acquireLockStep({ key: lockKey, timeout: 10, ttl: 30 })
    const project = updateHubProjectStep(input)
    releaseLockStep({ key: lockKey })
    return new WorkflowResponse(project)
  }
)

type DeleteHubProjectInput = {
  project_id: string
}

const deleteHubProjectStep = createStep(
  "delete-hub-project",
  async (input: DeleteHubProjectInput, { container }) => {
    const hubService = container.resolve<HubModuleService>(HUB_MODULE)
    const before = await hubService.getProject(input.project_id)
    if (!before || before.archived_at) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        "SWare Hub project tidak ditemukan."
      )
    }
    await hubService.archiveProject(input.project_id)
    return new StepResponse(true, {
      project_id: input.project_id,
      is_active: before.is_active,
    })
  },
  async (
    compensation: { project_id: string; is_active: boolean } | undefined,
    { container }
  ) => {
    if (!compensation) return
    const hubService = container.resolve<HubModuleService>(HUB_MODULE)
    await hubService.restoreProject(compensation.project_id)
    await hubService.updateHubProjects({
      id: compensation.project_id,
      is_active: compensation.is_active,
    } as never)
  }
)

export const deleteHubProjectWorkflow = createWorkflow(
  "delete-hub-project",
  (input: DeleteHubProjectInput) => {
    const result = deleteHubProjectStep(input)
    return new WorkflowResponse(result)
  }
)
