import { MedusaError } from "@medusajs/framework/utils"
import { createStep, createWorkflow, StepResponse, transform, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { acquireLockStep, releaseLockStep } from "@medusajs/medusa/core-flows"
import { CLOUD_MODULE, type CloudActor, type CloudFileRecord, type CloudOptionLink } from "../../modules/cloud/service"
import type CloudModuleService from "../../modules/cloud/service"

type CreateCloudFileWorkflowInput = {
  data: {
    name: string
    name_file: string
    version: string
    size: number
    format: string
    mime_type: string
    storage_key: string
    upload_at: Date
    is_active: boolean
  }
  product_ids: string[]
  blocked_user_ids: string[]
  option_links: CloudOptionLink[]
  actor: CloudActor
}

const createCloudFileStep = createStep(
  "create-cloud-file",
  async (input: CreateCloudFileWorkflowInput, { container }) => {
    const cloudService = container.resolve<CloudModuleService>(CLOUD_MODULE)
    const file = await cloudService.createFileWithRelations(
      input.data,
      input.product_ids,
      input.blocked_user_ids,
      input.option_links,
      input.actor
    )
    return new StepResponse(file)
  }
)

export const createCloudFileWorkflow = createWorkflow(
  "create-cloud-file",
  (input: CreateCloudFileWorkflowInput) => {
    const file = createCloudFileStep(input)
    return new WorkflowResponse(file)
  }
)

type UpdateCloudFileWorkflowInput = {
  file_id: string
  changes: {
    name?: string
    name_file?: string
    version?: string
    size?: number
    format?: string
    mime_type?: string
    storage_key?: string
    upload_at?: Date
    is_active?: boolean
  }
  product_ids?: string[]
  blocked_user_ids?: string[]
  option_links?: CloudOptionLink[]
  actor: CloudActor
}

const updateCloudFileStep = createStep(
  "update-cloud-file",
  async (input: UpdateCloudFileWorkflowInput, { container }) => {
    const cloudService = container.resolve<CloudModuleService>(CLOUD_MODULE)
    const beforeFile = await cloudService.getFileRecord(input.file_id)
    if (!beforeFile) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `Cloud file ${input.file_id} not found.`
      )
    }
    const beforeLinks = await cloudService.getFileLinkIds(input.file_id)
    const file = await cloudService.updateFileWithRelations(
      input.file_id,
      input.changes,
      input.product_ids,
      input.blocked_user_ids,
      input.option_links,
      input.actor
    )
    return new StepResponse(
      file,
      {
        file_id: input.file_id,
        fields: {
          name: beforeFile.name,
          name_file: beforeFile.name_file,
          version: beforeFile.version,
          size: Number(beforeFile.size),
          format: beforeFile.format,
          mime_type: beforeFile.mime_type,
          storage_key: beforeFile.storage_key,
          upload_at:
            beforeFile.upload_at instanceof Date
              ? beforeFile.upload_at
              : new Date(beforeFile.upload_at),
          is_active: beforeFile.is_active,
        },
        product_ids: beforeLinks.productIds,
        blocked_user_ids: beforeLinks.blockedUserIds,
        option_links: beforeLinks.optionEligible,
      }
    )
  },
  async (
    compensation: {
      file_id: string
      fields: Record<string, unknown>
      product_ids: string[]
      blocked_user_ids: string[]
      option_links: CloudOptionLink[]
    } | undefined,
    { container }
  ) => {
    if (!compensation) {
      return
    }
    const cloudService = container.resolve<CloudModuleService>(CLOUD_MODULE)
    await cloudService.revertUpdate(compensation.file_id, {
      fields: compensation.fields as never,
      productIds: compensation.product_ids,
      blockedUserIds: compensation.blocked_user_ids,
      optionLinks: compensation.option_links,
    })
  }
)

export const updateCloudFileWorkflow = createWorkflow(
  "update-cloud-file",
  (input: UpdateCloudFileWorkflowInput) => {
    const lockKey = transform({ input }, (data) => {
      return `cloud-file-${data.input.file_id}`
    })
    acquireLockStep({ key: lockKey, timeout: 10, ttl: 30 })
    const file = updateCloudFileStep(input)
    releaseLockStep({ key: lockKey })
    return new WorkflowResponse(file)
  }
)

type DeleteCloudFileWorkflowInput = {
  file_id: string
  actor: CloudActor
}

const deleteCloudFileStep = createStep<
  DeleteCloudFileWorkflowInput,
  CloudFileRecord | null,
  { file_id: string; was_active: boolean } | null
>(
  "delete-cloud-file",
  async (input, { container }) => {
    const cloudService = container.resolve<CloudModuleService>(CLOUD_MODULE)
    const before = await cloudService.getFileRecord(input.file_id)
    if (!before) {
      return new StepResponse(null, null)
    }
    const archived = await cloudService.softDeleteFile(
      input.file_id,
      input.actor
    )
    return new StepResponse(
      archived,
      { file_id: input.file_id, was_active: before.is_active }
    )
  },
  async (
    compensation: { file_id: string; was_active: boolean } | null | undefined,
    { container }
  ) => {
    if (!compensation) {
      return
    }
    const cloudService = container.resolve<CloudModuleService>(CLOUD_MODULE)
    await cloudService.restoreArchivedFile(
      compensation.file_id,
      compensation.was_active,
      { actor_id: null, actor_name: "system" }
    )
  }
)

export const deleteCloudFileWorkflow = createWorkflow(
  "delete-cloud-file",
  (input: DeleteCloudFileWorkflowInput) => {
    const lockKey = transform({ input }, (data) => {
      return `cloud-file-${data.input.file_id}`
    })
    acquireLockStep({ key: lockKey, timeout: 10, ttl: 30 })
    const file = deleteCloudFileStep(input)
    releaseLockStep({ key: lockKey })
    return new WorkflowResponse(file)
  }
)
