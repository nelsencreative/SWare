import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import CloudModuleService, {
  CLOUD_MODULE,
} from "../../../../../modules/cloud/service"
import {
  serializeCloudFile,
  serializeCloudHistory,
} from "../../../../../modules/cloud/utils/serialize"
import {
  sanitizeDisplayFilename,
  validateCloudFile,
  type UploadedFileLike,
} from "../../../../../lib/file-validation"
import {
  STORAGE_BUCKETS,
  deleteStorageFile,
  saveBufferToStorage,
} from "../../../../../lib/storage"
import { getAdminActor } from "../../../../utils/actor"
import { updateCloudFileWorkflow } from "../../../../../workflows/cloud/cloud-file-workflows"
import { deleteCloudFileWorkflow } from "../../../../../workflows/cloud/cloud-file-workflows"
import { parseBooleanField, parseOptionEligibleField, parseStringArrayField } from "../../utils"

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  const fileId = req.params.id
  const cloudService = req.scope.resolve<CloudModuleService>(CLOUD_MODULE)
  const existing = await cloudService.getFileRecord(fileId)

  if (!existing || existing.archived_at) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      "File cloud storage tidak ditemukan."
    )
  }

  const body = ((req as unknown as { body?: Record<string, unknown> }).body ??
    {}) as Record<string, unknown>
  const uploadedFile = (
    req as MedusaRequest & { file?: UploadedFileLike }
  ).file

  const changes: Record<string, unknown> = {}
  if (body.name !== undefined) {
    const name = String(body.name ?? "").trim()
    if (!name) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Nama file wajib diisi."
      )
    }
    changes.name = name
  }
  if (body.version !== undefined) {
    const version = String(body.version ?? "").trim()
    if (!version) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Versi file wajib diisi."
      )
    }
    changes.version = version
  }
  if (body.is_active !== undefined) {
    changes.is_active = parseBooleanField(body.is_active)
  }

  let productIds = parseStringArrayField(body.product_eligible)
  let optionLinks = parseOptionEligibleField(body.option_eligible)

  if (optionLinks !== undefined) {
    const optionProductIds = optionLinks.map((item) => item.product_id)
    productIds = Array.from(
      new Set([...(productIds ?? []), ...optionProductIds])
    )
    if (!productIds.length) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Pilih minimal satu produk yang berhak mengakses file."
      )
    }
    optionLinks = optionLinks.filter((item) =>
      productIds?.includes(item.product_id)
    )
  } else if (productIds !== undefined) {
    if (!productIds.length) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Pilih minimal satu produk yang berhak mengakses file."
      )
    }
    const existingLinks = await cloudService.getFileLinkIds(fileId)
    optionLinks = existingLinks.optionEligible.filter((item) =>
      productIds?.includes(item.product_id)
    )
  }
  const blockedUserIds = parseStringArrayField(body.blocked_user)

  const actor = await getAdminActor(req)
  let newStorageKey: string | null = null
  const oldStorageKey = existing.storage_key

  if (uploadedFile) {
    const validation = validateCloudFile(uploadedFile)
    if (!validation.ok) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, validation.error)
    }
    newStorageKey = await saveBufferToStorage(
      STORAGE_BUCKETS.cloudFiles,
      uploadedFile.buffer,
      validation.extension
    )
    changes.name_file = sanitizeDisplayFilename(uploadedFile.originalname)
    changes.size = uploadedFile.size || uploadedFile.buffer.length
    changes.format = validation.format
    changes.mime_type = validation.mimeType
    changes.storage_key = newStorageKey
    changes.upload_at = new Date()
  }

  try {
    const { result } = await updateCloudFileWorkflow(req.scope).run({
      input: {
        file_id: fileId,
        changes,
        product_ids: productIds,
        blocked_user_ids: blockedUserIds,
        option_links: optionLinks,
        actor,
      },
    })

    const record = await cloudService.getFileRecord(fileId)
    const links = await cloudService.getFileLinkIds(fileId)

    if (newStorageKey && oldStorageKey && newStorageKey !== oldStorageKey) {
      await deleteStorageFile(oldStorageKey).catch(() => undefined)
    }

    res.json({
      file: record
        ? serializeCloudFile(
            record,
            links.productIds,
            links.blockedUserIds,
            links.optionEligible
          )
        : result,
      history: (await cloudService.listRecentHistory(100)).map((entry) =>
        serializeCloudHistory(entry as never)
      ),
    })
  } catch (error) {
    if (newStorageKey) {
      await deleteStorageFile(newStorageKey).catch(() => undefined)
    }
    throw error
  }
}

export const DELETE = async (req: MedusaRequest, res: MedusaResponse) => {
  const fileId = req.params.id
  const cloudService = req.scope.resolve<CloudModuleService>(CLOUD_MODULE)
  const existing = await cloudService.getFileRecord(fileId)

  if (!existing || existing.archived_at) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      "File cloud storage tidak ditemukan."
    )
  }

  const actor = await getAdminActor(req)
  await deleteCloudFileWorkflow(req.scope).run({
    input: { file_id: fileId, actor },
  })

  res.json({ success: true })
}
