import type { HubProjectImageRecord, HubProjectRecord } from "../service"

export type SerializedHubProjectImage = {
  id: string
  file_name: string
  mime_type: string
  size: number
  url: string
}

export type SerializedHubProject = {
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
  features: string[]
  sort_order: number
  is_active: boolean
  has_icon: boolean
  icon_url: string | null
  icon_file_name: string | null
  images: SerializedHubProjectImage[]
  created_at?: Date | string
  updated_at?: Date | string
}

const normalizeFeatures = (value: unknown): string[] => {
  if (Array.isArray(value)) {
    return value.map((item) => String(item)).filter(Boolean)
  }
  if (typeof value === "string") {
    return value
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
  }
  return []
}

export const serializeHubProject = (
  project: HubProjectRecord,
  images: HubProjectImageRecord[] = [],
  urlFor: (kind: "icon" | "image", id: string) => string
): SerializedHubProject => ({
  id: project.id,
  name: project.name,
  slug: project.slug,
  tagline: project.tagline,
  description: project.description,
  status: project.status,
  platform: project.platform ?? null,
  release_label: project.release_label ?? null,
  release_date: project.release_date ?? null,
  link_url: project.link_url ?? null,
  link_name: project.link_name ?? null,
  features: normalizeFeatures(project.features),
  sort_order: Number(project.sort_order ?? 0),
  is_active: project.is_active,
  has_icon: Boolean(project.icon_storage_key),
  icon_url: project.icon_storage_key ? urlFor("icon", project.id) : null,
  icon_file_name: project.icon_file_name ?? null,
  images: images.map((image) => ({
    id: image.id,
    file_name: image.file_name,
    mime_type: image.mime_type,
    size: image.size,
    url: urlFor("image", image.id),
  })),
  created_at: project.created_at,
  updated_at: project.updated_at,
})
