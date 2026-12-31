import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import CloudModuleService, {
  CLOUD_MODULE,
} from "../../../../modules/cloud/service"
import {
  serializeCloudFile,
  serializeCloudHistory,
} from "../../../../modules/cloud/utils/serialize"
import {
  sanitizeDisplayFilename,
  validateCloudFile,
  type UploadedFileLike,
} from "../../../../lib/file-validation"
import {
  STORAGE_BUCKETS,
  deleteStorageFile,
  saveBufferToStorage,
} from "../../../../lib/storage"
import { getAdminActor } from "../../../utils/actor"
import { createCloudFileWorkflow } from "../../../../workflows/cloud/cloud-file-workflows"
import { parseBooleanField, parseOptionEligibleField, parseStringArrayField } from "../utils"

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const cloudService = req.scope.resolve<CloudModuleService>(CLOUD_MODULE)
  const files = await cloudService.listActiveFilesWithLinks()
  const history = await cloudService.listRecentHistory(100)

  res.json({
    files: files.map(({ file, productIds, blockedUserIds, optionEligible }) =>
      serializeCloudFile(file, productIds, blockedUserIds, optionEligible)
    ),
    history: history.map((entry) =>
      serializeCloudHistory(entry as never)
    ),
  })
}

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  const cloudService = req.scope.resolve<CloudModuleService>(CLOUD_MODULE)
  const file = (req as MedusaRequest & { file?: UploadedFileLike }).file
  const validation = validateCloudFile(file)

  if (!validation.ok) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, validation.error)
  }

  const body = ((req as unknown as { body?: Record<string, unknown> }).body ??
    {}) as Record<string, unknown>
  const name = String(body.name ?? "").trim()
  const version = String(body.version ?? "").trim()
  const rawProductIds = parseStringArrayField(body.product_eligible) ?? []
  const optionLinks = parseOptionEligibleField(body.option_eligible) ?? []
  const productIds = Array.from(
    new Set([...rawProductIds, ...optionLinks.map((item) => item.product_id)])
  )
  const filteredOptionLinks = optionLinks.filter((item) =>
    productIds.includes(item.product_id)
  )
  const blockedUserIds = parseStringArrayField(body.blocked_user) ?? []
  const isActive = parseBooleanField(body.is_active, true)

  if (!name) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Nama file wajib diisi."
    )
  }
  if (!version) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Versi file wajib diisi."
    )
  }
  if (!productIds.length) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Pilih minimal satu produk yang berhak mengakses file."
    )
  }

  const actor = await getAdminActor(req)
  const uploaded = file as UploadedFileLike
  const storageKey = await saveBufferToStorage(
    STORAGE_BUCKETS.cloudFiles,
    uploaded.buffer,
    validation.extension
  )

  try {
    const { result } = await createCloudFileWorkflow(req.scope).run({
      input: {
        data: {
          name,
          name_file: sanitizeDisplayFilename(uploaded.originalname),
          version,
          size: uploaded.size || uploaded.buffer.length,
          format: validation.format,
          mime_type: validation.mimeType,
          storage_key: storageKey,
          upload_at: new Date(),
          is_active: isActive,
        },
        product_ids: productIds,
        blocked_user_ids: blockedUserIds,
        option_links: filteredOptionLinks,
        actor,
      },
    })

    const created = result as { id: string }
    const record = await cloudService.getFileRecord(created.id)
    const links = await cloudService.getFileLinkIds(created.id)
    res.status(200).json({
      file: record
        ? serializeCloudFile(
            record,
            links.productIds,
            links.blockedUserIds,
            links.optionEligible
          )
        : null,
    })
  } catch (error) {
    await deleteStorageFile(storageKey).catch(() => undefined)
    throw error
  }
}
