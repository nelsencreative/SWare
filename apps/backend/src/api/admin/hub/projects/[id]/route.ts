import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import {
  MAX_HUB_ICON_SIZE,
  MAX_HUB_IMAGE_SIZE,
  sanitizeDisplayFilename,
  validateHubImage,
  type UploadedFileLike,
} from "../../../../../lib/file-validation"
import {
  STORAGE_BUCKETS,
  deleteStorageFile,
  saveBufferToStorage,
} from "../../../../../lib/storage"
import { serializeHubProject } from "../../../../../modules/hub/utils/serialize"
import {
  getHubService,
  parseBooleanValue,
  parseFeatures,
  parseNumberValue,
  parseOptionalDate,
  parseOptionalText,
  slugify,
} from "../../utils"
import {
  deleteHubProjectWorkflow,
  updateHubProjectWorkflow,
} from "../../../../../workflows/hub/hub-project-workflows"

const ADMIN_MEDIA_PREFIX = "/admin/hub/projects"

type UploadedFiles = {
  icon?: UploadedFileLike[]
  images?: UploadedFileLike[]
}

const readBody = (req: MedusaRequest) => {
  const raw = (req as unknown as { body?: unknown }).body
  if (typeof raw === "string" && raw.trim()) {
    try {
      const parsed = JSON.parse(raw)
      if (parsed && typeof parsed === "object") {
        return parsed as Record<string, unknown>
      }
    } catch {
      return {} as Record<string, unknown>
    }
  }
  return (raw ?? {}) as Record<string, unknown>
}

const parseImageIdList = (value: unknown): string[] => {
  const flatten = (input: unknown): string[] => {
    if (Array.isArray(input)) return input.flatMap(flatten)
    if (typeof input === "string") return [input]
    if (input && typeof input === "object") {
      return Object.values(input as Record<string, unknown>).flatMap(flatten)
    }
    return []
  }
  return flatten(value)
    .join(",")
    .split(/[^A-Za-z0-9_]+/)
    .map((item) => item.trim())
    .filter(Boolean)
}

const notFound = () =>
  new MedusaError(
    MedusaError.Types.NOT_FOUND,
    "SWare Hub project tidak ditemukan."
  )

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const hubService = getHubService(req)
  const project = await hubService.getProject(req.params.id)

  if (!project || project.archived_at) {
    throw notFound()
  }

  const images = await hubService.listProjectImages(project.id)

  res.json({
    project: serializeHubProject(project, images, (kind, id) =>
      kind === "icon"
        ? `${ADMIN_MEDIA_PREFIX}/${project.id}/icon`
        : `${ADMIN_MEDIA_PREFIX}/${project.id}/images/${id}`
    ),
  })
}

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  const hubService = getHubService(req)
  const existing = await hubService.getProject(req.params.id)

  if (!existing || existing.archived_at) {
    throw notFound()
  }

  const body = readBody(req)
  const files = ((req as unknown as { files?: UploadedFiles }).files ??
    {}) as UploadedFiles


  const changes: Record<string, unknown> = {}

  if (body.name !== undefined) {
    const name = String(body.name ?? "").trim()
    if (!name) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Nama projek wajib diisi."
      )
    }
    changes.name = name
  }

  if (body.slug !== undefined) {
    const slug = slugify(String(body.slug ?? "").trim())
    if (!slug) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Slug projek tidak valid."
      )
    }
    const clash = await hubService.getProjectBySlug(slug)
    if (clash && clash.id !== existing.id && !clash.archived_at) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        `Slug "${slug}" sudah dipakai projek lain.`
      )
    }
    changes.slug = slug
  }

  if (body.tagline !== undefined) {
    changes.tagline = String(body.tagline ?? "").trim()
  }
  if (body.description !== undefined) {
    changes.description = String(body.description ?? "").trim()
  }
  if (body.status !== undefined) {
    changes.status = String(body.status ?? "").trim() || "In Development"
  }
  if (body.platform !== undefined) {
    changes.platform = parseOptionalText(body.platform)
  }
  if (body.release_label !== undefined) {
    changes.release_label = parseOptionalText(body.release_label)
  }
  if (body.release_date !== undefined) {
    changes.release_date = parseOptionalDate(body.release_date)
  }
  if (body.link_url !== undefined) {
    changes.link_url = parseOptionalText(body.link_url)
  }
  if (body.link_name !== undefined) {
    changes.link_name = parseOptionalText(body.link_name)
  }
  if (body.features !== undefined) {
    changes.features = parseFeatures(body.features)
  }
  if (body.sort_order !== undefined) {
    changes.sort_order = parseNumberValue(body.sort_order, 0)
  }
  if (body.is_active !== undefined) {
    changes.is_active = parseBooleanValue(body.is_active, true)
  }

  const savedKeys: string[] = []
  const removeIcon = parseBooleanValue(body.remove_icon, false)

  if (removeIcon) {
    changes.icon_storage_key = null
    changes.icon_file_name = null
    changes.icon_mime_type = null
  }

  const icon = files.icon?.[0]
  if (icon) {
    const validation = validateHubImage(icon, MAX_HUB_ICON_SIZE, "Icon projek")
    if (!validation.ok) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, validation.error)
    }
    const key = await saveBufferToStorage(
      STORAGE_BUCKETS.hubMedia,
      icon.buffer,
      validation.extension
    )
    savedKeys.push(key)
    changes.icon_storage_key = key
    changes.icon_file_name = sanitizeDisplayFilename(icon.originalname)
    changes.icon_mime_type = validation.mimeType
  }

  const removeImageIds = parseImageIdList(body.remove_image_ids)
  const existingImages = await hubService.listProjectImages(existing.id)
  const removedImages = existingImages.filter((image) =>
    removeImageIds.includes(image.id)
  )

  const newImages: {
    storage_key: string
    file_name: string
    mime_type: string
    size: number
  }[] = []

  for (const image of files.images ?? []) {
    const validation = validateHubImage(image, MAX_HUB_IMAGE_SIZE, "Image preview")
    if (!validation.ok) {
      await Promise.all(
        [...savedKeys, ...newImages.map((item) => item.storage_key)].map((key) =>
          deleteStorageFile(key).catch(() => undefined)
        )
      )
      throw new MedusaError(MedusaError.Types.INVALID_DATA, validation.error)
    }
    const key = await saveBufferToStorage(
      STORAGE_BUCKETS.hubMedia,
      image.buffer,
      validation.extension
    )
    newImages.push({
      storage_key: key,
      file_name: sanitizeDisplayFilename(image.originalname),
      mime_type: validation.mimeType,
      size: image.size || image.buffer.length,
    })
  }

  try {
    for (const image of removedImages) {
      await hubService.deleteProjectImage(existing.id, image.id)
    }

    await updateHubProjectWorkflow(req.scope).run({
      input: {
        project_id: existing.id,
        data: changes,
        images: newImages,
      },
    })

    if (removeIcon && existing.icon_storage_key) {
      await deleteStorageFile(existing.icon_storage_key).catch(() => undefined)
    }
    if (icon && existing.icon_storage_key) {
      await deleteStorageFile(existing.icon_storage_key).catch(() => undefined)
    }
    await Promise.all(
      removedImages.map((image) =>
        deleteStorageFile(image.storage_key).catch(() => undefined)
      )
    )

    const project = await hubService.getProject(existing.id)
    const images = project
      ? await hubService.listProjectImages(project.id)
      : []

    res.json({
      project: project
        ? serializeHubProject(project, images, (kind, id) =>
            kind === "icon"
              ? `${ADMIN_MEDIA_PREFIX}/${project.id}/icon`
              : `${ADMIN_MEDIA_PREFIX}/${project.id}/images/${id}`
          )
        : null,
    })
  } catch (error) {
    await Promise.all(
      [...savedKeys, ...newImages.map((item) => item.storage_key)].map((key) =>
        deleteStorageFile(key).catch(() => undefined)
      )
    )
    throw error
  }
}

export const DELETE = async (req: MedusaRequest, res: MedusaResponse) => {
  const hubService = getHubService(req)
  const existing = await hubService.getProject(req.params.id)

  if (!existing || existing.archived_at) {
    throw notFound()
  }

  await deleteHubProjectWorkflow(req.scope).run({
    input: { project_id: existing.id },
  })

  res.json({ success: true })
}
