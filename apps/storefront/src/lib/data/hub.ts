import { sdk } from "@lib/config"

export type StoreHubProjectImage = {
  id: string
  file_name: string
  mime_type: string
  size: number
  url: string
}

export type StoreHubProject = {
  id: string
  name: string
  slug: string
  tagline: string
  description: string
  status: string
  platform: string | null
  release_label: string | null
  release_date: string | null
  link_url: string | null
  link_name: string | null
  features: string[]
  sort_order: number
  is_active: boolean
  has_icon: boolean
  icon_url: string | null
  icon_file_name: string | null
  images: StoreHubProjectImage[]
  created_at?: string
  updated_at?: string
}

export const listHubProjects = async (): Promise<StoreHubProject[]> => {
  try {
    const { projects } = await sdk.client.fetch<{
      projects: StoreHubProject[]
    }>("/store/hub/projects", {
      method: "GET",
      cache: "no-store",
    })
    return projects ?? []
  } catch {
    return []
  }
}

export const retrieveHubProject = async (
  handle: string
): Promise<StoreHubProject | null> => {
  try {
    const { project } = await sdk.client.fetch<{
      project: StoreHubProject
    }>(`/store/hub/projects/${encodeURIComponent(handle)}`, {
      method: "GET",
      cache: "no-store",
    })
    return project ?? null
  } catch {
    return null
  }
}
