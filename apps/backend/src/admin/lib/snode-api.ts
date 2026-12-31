export type SNodePreset = {
  id: string
  name: string
  description: string | null
  memory: number
  cpu: number
  disk: number
  swap: number
  io: number
  threads: string | null
  allocation_limit: number
  backup_limit: number
  database_limit: number
  created_at?: string | null
  updated_at?: string | null
}

export type SNodePresetInput = {
  name: string
  description: string
  memory: number
  cpu: number
  disk: number
  swap: number
  io: number
  threads: string
  allocation_limit: number
  backup_limit: number
  database_limit: number
}

export type SNodeNodeOption = {
  id: number
  name: string
  fqdn: string
  public: boolean
  maintenance_mode: boolean
  memory: number
  disk: number
  cpu: number
}

export type SNodeUserOption = {
  id: number
  username: string
  email: string
  language?: string | null
  timezone?: string | null
}

export type SNodeEggVariable = {
  env_variable: string
  name: string
  description: string | null
  default_value: string
  rules: string[]
  user_viewable: boolean
  user_editable: boolean
  sort: number
}

export type SNodeEggOption = {
  id: number
  name: string
  description: string | null
  docker_image: string
  docker_images: Record<string, string>
  startup: string
  variables: SNodeEggVariable[]
}

export type SNodeAllocationOption = {
  id: number
  ip: string
  alias: string | null
  port: number
  assigned: boolean
}

export type SNodeServerCondition = {
  label: string
  tone: "success" | "warning" | "danger" | "neutral"
}

export type SNodeServerItem = {
  id: number
  uuid: string
  identifier: string
  name: string
  description: string
  suspended: boolean
  condition: SNodeServerCondition
  owner: { id: number; username: string; email: string }
  node: { id: number; name: string }
  egg: { id: number; name: string }
  allocation: string
  limits: {
    memory: number
    swap: number
    disk: number
    io: number
    cpu: number
    threads: string | null
  }
  feature_limits: {
    databases: number
    allocations: number
    backups: number
  }
  preset: { id: string | null; name: string }
  expires_at: string | null
  expiry_days: number | null
  expired: boolean
  created_at: string | null
}

export type SNodeOverview = {
  configured: boolean
  panel_url: string
  default_egg_name: string
  error: string | null
  presets: SNodePreset[]
  servers: SNodeServerItem[]
  nodes: SNodeNodeOption[]
  users: SNodeUserOption[]
  eggs: SNodeEggOption[]
  defaults: {
    egg_id: number | null
    node_id: number | null
  }
}

export type SNodeAction = "suspend" | "unsuspend" | "reinstall" | "delete"

const snodeFetch = async <T>(
  url: string,
  init?: RequestInit
): Promise<T> => {
  const response = await fetch(url, {
    credentials: "include",
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  })
  if (!response.ok) {
    let message = `Permintaan gagal (${response.status}).`
    try {
      const body = (await response.json()) as {
        message?: string
        error?: string
      }
      message = body.message || body.error || message
    } catch {
      // keep fallback message
    }
    throw new Error(message)
  }
  if (response.status === 204) return undefined as T
  const text = await response.text()
  if (!text) return undefined as T
  return JSON.parse(text) as T
}

export const getSNodeOverview = () =>
  snodeFetch<SNodeOverview>("/admin/snode/overview")

export const getSNodeAllocations = (nodeId: number) =>
  snodeFetch<{ allocations: SNodeAllocationOption[] }>(
    `/admin/snode/allocations?node_id=${nodeId}`
  ).then((result) => result.allocations)

export const listSNodePresets = () =>
  snodeFetch<{ presets: SNodePreset[] }>("/admin/snode/presets").then(
    (result) => result.presets
  )

export const createSNodePreset = (input: SNodePresetInput) =>
  snodeFetch<{ preset: SNodePreset }>("/admin/snode/presets", {
    method: "POST",
    body: JSON.stringify(input),
  }).then((result) => result.preset)

export const updateSNodePreset = (
  id: string,
  input: Partial<SNodePresetInput>
) =>
  snodeFetch<{ preset: SNodePreset }>(`/admin/snode/presets/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  }).then((result) => result.preset)

export const deleteSNodePreset = (id: string) =>
  snodeFetch<void>(`/admin/snode/presets/${id}`, { method: "DELETE" })

export type SNodeCreateServerInput = {
  mode: "quick" | "manual"
  name: string
  owner_id: number
  preset_id?: string | null
  expiry_days: number
  description?: string
  node_id?: number
  primary_allocation_id?: number
  additional_allocations?: number[]
  egg_id?: number
  docker_image?: string
  startup?: string
  environment?: Record<string, string>
  limits?: {
    memory: number
    cpu: number
    disk: number
    swap: number
    io: number
    threads: string | null
  }
  feature_limits?: {
    databases: number
    allocations: number
    backups: number
  }
}

export const createSNodeServer = (input: SNodeCreateServerInput) =>
  snodeFetch<{
    ok: boolean
    server: { id: number; name: string }
    preset: { id: string; name: string } | null
    expires_at: string
    expiry_days: number
  }>("/admin/snode/servers", {
    method: "POST",
    body: JSON.stringify(input),
  })

export type SNodeCreateUserInput = {
  email: string
  username: string
  password: string
  timezone: string
  language: string
}

export const createSNodeUser = (input: SNodeCreateUserInput) =>
  snodeFetch<{ user: SNodeUserOption }>("/admin/snode/users", {
    method: "POST",
    body: JSON.stringify(input),
  }).then((result) => result.user)

export type SNodeUpdateUserInput = {
  email: string
  username: string
  password?: string
  timezone?: string
  language: string
}

export const updateSNodeUser = (id: number, input: SNodeUpdateUserInput) =>
  snodeFetch<{ user: SNodeUserOption }>(`/admin/snode/users/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  }).then((result) => result.user)

export const runSNodeServerAction = (id: number, action: SNodeAction) =>
  snodeFetch<{ ok: boolean; message: string }>(
    `/admin/snode/servers/${id}/action`,
    {
      method: "POST",
      body: JSON.stringify({ action }),
    }
  )
