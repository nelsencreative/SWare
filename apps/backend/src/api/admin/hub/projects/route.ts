import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import {
  MAX_HUB_ICON_SIZE,
  MAX_HUB_IMAGE_SIZE,
  sanitizeDisplayFilename,
  validateHubImage,
  type UploadedFileLike,
} from "../../../../lib/file-validation"
import {
  STORAGE_BUCKETS,
  deleteStorageFile,
  saveBufferToStorage,
} from "../../../../lib/storage"
import { serializeHubProject } from "../../../../modules/hub/utils/serialize"
import {
  getHubService,
  parseBooleanValue,
  parseFeatures,
  parseNumberValue,
  parseOptionalDate,
  parseOptionalText,
  slugify,
} from "../utils"
import { createHubProjectWorkflow } from "../../../../workflows/hub/hub-project-workflows"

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

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const hubService = getHubService(req)
  const projects = await hubService.listActiveProjects()
  const images = await hubService.listImagesForProjects(
    projects.map((project) => project.id)
  )

  res.json({
    projects: projects.map((project) =>
      serializeHubProject(project, images[project.id] ?? [], (kind, id) =>
        kind === "icon"
          ? `${ADMIN_MEDIA_PREFIX}/${project.id}/icon`
          : `${ADMIN_MEDIA_PREFIX}/${project.id}/images/${id}`
      )
    ),
  })
}

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  const hubService = getHubService(req)
  const body = readBody(req)
  const files = ((req as unknown as { files?: UploadedFiles }).files ??
    {}) as UploadedFiles

  const name = String(body.name ?? "").trim()
  if (!name) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "Nama projek wajib diisi.")
  }

  const slug = slugify(String(body.slug ?? "").trim() || name)
  if (!slug) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "Slug projek tidak valid.")
  }

  const existing = await hubService.getProjectBySlug(slug)
  if (existing && !existing.archived_at) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      `Slug "${slug}" sudah dipakai projek lain.`
    )
  }

  const icon = files.icon?.[0]
  let iconKey: string | null = null
  let iconMime: string | null = null

  if (icon) {
    const validation = validateHubImage(icon, MAX_HUB_ICON_SIZE, "Icon projek")
    if (!validation.ok) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, validation.error)
    }
    iconKey = await saveBufferToStorage(
      STORAGE_BUCKETS.hubMedia,
      icon.buffer,
      validation.extension
    )
    iconMime = validation.mimeType
  }

  const storedImages: {
    storage_key: string
    file_name: string
    mime_type: string
    size: number
  }[] = []

  for (const image of files.images ?? []) {
    const validation = validateHubImage(image, MAX_HUB_IMAGE_SIZE, "Image preview")
    if (!validation.ok) {
      await deleteStorageFile(iconKey ?? "").catch(() => undefined)
      await Promise.all(
        storedImages.map((item) =>
          deleteStorageFile(item.storage_key).catch(() => undefined)
        )
      )
      throw new MedusaError(MedusaError.Types.INVALID_DATA, validation.error)
    }
    const key = await saveBufferToStorage(
      STORAGE_BUCKETS.hubMedia,
      image.buffer,
      validation.extension
    )
    storedImages.push({
      storage_key: key,
      file_name: sanitizeDisplayFilename(image.originalname),
      mime_type: validation.mimeType,
      size: image.size || image.buffer.length,
    })
  }

  try {
    const { result } = await createHubProjectWorkflow(req.scope).run({
      input: {
        data: {
          name,
          slug,
          tagline: String(body.tagline ?? "").trim(),
          description: String(body.description ?? "").trim(),
          status: String(body.status ?? "In Development").trim() || "In Development",
          platform: parseOptionalText(body.platform),
          release_label: parseOptionalText(body.release_label),
          release_date: parseOptionalDate(body.release_date),
          link_url: parseOptionalText(body.link_url),
          link_name: parseOptionalText(body.link_name),
          features: parseFeatures(body.features),
          sort_order: parseNumberValue(body.sort_order, 0),
          is_active: parseBooleanValue(body.is_active, true),
          icon_storage_key: iconKey,
          icon_file_name: icon
            ? sanitizeDisplayFilename(icon.originalname)
            : null,
          icon_mime_type: iconMime,
        },
        images: storedImages,
      },
    })

    const created = result as { id?: string } | string
    const createdId =
      typeof created === "string" ? created : created?.id ?? null
    const project = createdId ? await hubService.getProject(createdId) : null
    const images = project
      ? await hubService.listProjectImages(project.id)
      : []

    res.status(200).json({
      project: project
        ? serializeHubProject(project, images, (kind, id) =>
            kind === "icon"
              ? `${ADMIN_MEDIA_PREFIX}/${project.id}/icon`
              : `${ADMIN_MEDIA_PREFIX}/${project.id}/images/${id}`
          )
        : null,
    })
  } catch (error) {
    await deleteStorageFile(iconKey ?? "").catch(() => undefined)
    await Promise.all(
      storedImages.map((item) =>
        deleteStorageFile(item.storage_key).catch(() => undefined)
      )
    )
    throw error
  }
}
