import { MedusaError } from "@medusajs/framework/utils"

export type SNodeNode = {
  id: number
  name: string
  fqdn: string
  public: boolean
  maintenance_mode: boolean
  memory: number
  disk: number
  cpu: number
}

export type SNodeUser = {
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

export type SNodeEgg = {
  id: number
  name: string
  description: string | null
  docker_image: string
  docker_images: Record<string, string>
  startup: string
  variables: SNodeEggVariable[]
}

export type SNodeAllocation = {
  id: number
  ip: string
  alias: string | null
  port: number
  assigned: boolean
}

export type SNodeServerInfo = {
  id: number
  uuid: string
  identifier: string
  name: string
  description: string | null
  status: string | null
  suspended: boolean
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
  owner_id: number
  owner_name: string | null
  owner_email: string | null
  node_id: number
  node_name: string | null
  egg_id: number
  egg_name: string | null
  allocation_id: number | null
  allocations: SNodeAllocation[]
  installed: boolean
  image: string
  startup: string
  created_at: string | null
  updated_at: string | null
}

type JsonResource = {
  object?: string
  attributes?: Record<string, unknown>
}

type JsonListResponse = {
  data?: JsonResource[]
  meta?: { pagination?: { total_pages?: number } }
}

type JsonItemResponse = JsonResource & {
  attributes?: Record<string, unknown>
}

const DEFAULT_API_URL = "https://panel.snode.web.id/api/application"

export const getSNodeEnv = () => {
  const apiUrl = (
    process.env.SNODE_API_URL ||
    (process.env.SNODE_PANEL_URL
      ? `${process.env.SNODE_PANEL_URL.replace(/\/+$/, "")}/api/application`
      : DEFAULT_API_URL)
  )
    .trim()
    .replace(/\/+$/, "")
  const apiKey = (process.env.SNODE_API_KEY || "").trim()
  const panelUrl = (
    process.env.SNODE_PANEL_URL ||
    apiUrl.replace(/\/api\/application\/?$/, "")
  )
    .trim()
    .replace(/\/+$/, "")
  const defaultEggName = (
    process.env.SNODE_DEFAULT_EGG_NAME || "Node.js generic"
  ).trim()

  return {
    apiUrl,
    apiKey,
    panelUrl,
    defaultEggName,
    configured: Boolean(apiKey),
  }
}

const requireConfig = () => {
  const config = getSNodeEnv()
  if (!config.configured) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Integrasi SNode belum dikonfigurasi. Set SNODE_API_URL dan SNODE_API_KEY di environment backend SWare."
    )
  }
  return config
}

const extractError = async (response: Response) => {
  const fallback = `SNode API HTTP ${response.status}`
  try {
    const body = (await response.json()) as {
      errors?: Array<{ detail?: string; code?: string }>
      message?: string
    }
    if (Array.isArray(body.errors) && body.errors.length) {
      const detail = body.errors
        .map((item) => item.detail || item.code)
        .filter(Boolean)
        .join("; ")
      if (detail) return detail
    }
    if (body.message) return body.message
  } catch {
    // Non JSON error body; fall through to the status line.
  }
  return fallback
}

const snodeRequest = async <T>(
  path: string,
  init: RequestInit = {}
): Promise<T> => {
  const config = requireConfig()
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 25000)
  try {
    const headers: Record<string, string> = {
      Accept: "application/json",
      Authorization: `Bearer ${config.apiKey}`,
      ...(init.headers as Record<string, string> | undefined),
    }
    if (init.body && !headers["Content-Type"]) {
      headers["Content-Type"] = "application/json"
    }
    const response = await fetch(`${config.apiUrl}${path}`, {
      ...init,
      headers,
      signal: controller.signal,
    })
    if (!response.ok) {
      const detail = await extractError(response)
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        response.status === 401 || response.status === 403
          ? `Akses SNode ditolak. Periksa SNODE_API_KEY dan izin API key. (${detail})`
          : detail
      )
    }
    if (response.status === 204) return undefined as T
    const text = await response.text()
    if (!text) return undefined as T
    return JSON.parse(text) as T
  } catch (error) {
    if (error instanceof MedusaError) throw error
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Permintaan ke SNode timeout."
      )
    }
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      `Gagal terhubung ke SNode: ${
        error instanceof Error ? error.message : String(error)
      }`
    )
  } finally {
    clearTimeout(timer)
  }
}

const withQuery = (path: string, params: Record<string, string>) => {
  const search = new URLSearchParams(params).toString()
  return `${path}${path.includes("?") ? "&" : "?"}${search}`
}

const listAll = async <T>(
  path: string,
  params: Record<string, string> = {}
): Promise<T[]> => {
  const items: T[] = []
  let page = 1
  let totalPages = 1
  do {
    const payload = await snodeRequest<JsonListResponse>(
      withQuery(path, { ...params, per_page: "100", page: String(page) })
    )
    for (const item of payload.data ?? []) {
      if (item.attributes) items.push(item.attributes as T)
    }
    totalPages = Number(payload.meta?.pagination?.total_pages ?? 1) || 1
    page += 1
  } while (page <= totalPages && page <= 20)
  return items
}

const num = (value: unknown, fallback = 0) => {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

const str = (value: unknown) =>
  value === null || value === undefined ? null : String(value)

const related = (
  attributes: Record<string, unknown>,
  key: string
): Record<string, unknown> | null => {
  const relationships = attributes.relationships as
    | Record<string, { data?: JsonResource | JsonResource[] | null }>
    | undefined
  const data = relationships?.[key]?.data
  if (!data) return null
  if (Array.isArray(data)) return null
  return (data.attributes as Record<string, unknown>) ?? null
}

const relatedList = (
  attributes: Record<string, unknown>,
  key: string
): Record<string, unknown>[] => {
  const relationships = attributes.relationships as
    | Record<string, { data?: JsonResource | JsonResource[] | null }>
    | undefined
  const data = relationships?.[key]?.data
  if (!Array.isArray(data)) return []
  return data
    .map((item) => (item.attributes as Record<string, unknown>) ?? {})
    .filter(Boolean)
}

export const listSNodeNodes = async (): Promise<SNodeNode[]> => {
  const rows = await listAll<Record<string, unknown>>("/nodes")
  return rows.map((row) => ({
    id: num(row.id),
    name: String(row.name ?? `Node ${row.id}`),
    fqdn: String(row.fqdn ?? ""),
    public: Boolean(row.public),
    maintenance_mode: Boolean(row.maintenance_mode),
    memory: num(row.memory),
    disk: num(row.disk),
    cpu: num(row.cpu),
  }))
}

export const listSNodeUsers = async (): Promise<SNodeUser[]> => {
  const rows = await listAll<Record<string, unknown>>("/users")
  return rows.map((row) => ({
    id: num(row.id),
    username: String(row.username ?? ""),
    email: String(row.email ?? ""),
    language: str(row.language),
    timezone: str(row.timezone),
  }))
}

export type SNodeCreateUserPayload = {
  email: string
  username: string
  password: string
  timezone: string
  language: string
}

export type SNodeUpdateUserPayload = {
  email: string
  username: string
  password?: string
  timezone?: string
  language: string
}

const mapUser = (
  attributes: Record<string, unknown>,
  fallback?: { username?: string; email?: string }
): SNodeUser => ({
  id: num(attributes.id),
  username: String(attributes.username ?? fallback?.username ?? ""),
  email: String(attributes.email ?? fallback?.email ?? ""),
  language: str(attributes.language),
  timezone: str(attributes.timezone),
})

export const createSNodeUser = async (
  payload: SNodeCreateUserPayload
): Promise<SNodeUser> => {
  const response = await snodeRequest<JsonItemResponse>("/users", {
    method: "POST",
    body: JSON.stringify(payload),
  })
  return mapUser((response.attributes ?? {}) as Record<string, unknown>, {
    username: payload.username,
    email: payload.email,
  })
}

export const updateSNodeUser = async (
  id: number,
  payload: SNodeUpdateUserPayload
): Promise<SNodeUser> => {
  const body: Record<string, unknown> = {
    email: payload.email,
    username: payload.username,
    language: payload.language,
  }
  if (payload.timezone) body.timezone = payload.timezone
  if (payload.password) body.password = payload.password
  const response = await snodeRequest<JsonItemResponse>(`/users/${id}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  })
  return mapUser((response.attributes ?? {}) as Record<string, unknown>, {
    username: payload.username,
    email: payload.email,
  })
}

export const listSNodeEggs = async (): Promise<SNodeEgg[]> => {
  const rows = await listAll<Record<string, unknown>>("/eggs", {
    include: "variables",
  })
  return rows.map((row) => {
    const variables = relatedList(row, "variables").map((variable) => ({
      env_variable: String(variable.env_variable ?? ""),
      name: String(variable.name ?? variable.env_variable ?? ""),
      description: str(variable.description),
      default_value:
        variable.default_value === null || variable.default_value === undefined
          ? ""
          : String(variable.default_value),
      rules: Array.isArray(variable.rules)
        ? variable.rules.map((rule) => String(rule))
        : [],
      user_viewable: Boolean(variable.user_viewable),
      user_editable: Boolean(variable.user_editable),
      sort: num(variable.sort),
    }))
    variables.sort((a, b) => a.sort - b.sort)
    return {
      id: num(row.id),
      name: String(row.name ?? `Egg ${row.id}`),
      description: str(row.description),
      docker_image: String(row.docker_image ?? ""),
      docker_images:
        row.docker_images && typeof row.docker_images === "object"
          ? (row.docker_images as Record<string, string>)
          : {},
      startup: String(row.startup ?? ""),
      variables,
    }
  })
}

export const listSNodeAllocations = async (
  nodeId: number
): Promise<SNodeAllocation[]> => {
  const rows = await listAll<Record<string, unknown>>(
    `/nodes/${nodeId}/allocations`
  )
  return rows.map((row) => ({
    id: num(row.id),
    ip: String(row.ip ?? "0.0.0.0"),
    alias: str(row.alias),
    port: num(row.port),
    assigned: Boolean(row.assigned),
  }))
}

const mapServer = (
  attributes: Record<string, unknown>
): SNodeServerInfo => {
  const limits = (attributes.limits ?? {}) as Record<string, unknown>
  const featureLimits = (attributes.feature_limits ?? {}) as Record<
    string,
    unknown
  >
  const container = (attributes.container ?? {}) as Record<string, unknown>
  const owner = related(attributes, "user")
  const node = related(attributes, "node")
  const egg = related(attributes, "egg")
  const allocations = relatedList(attributes, "allocations").map(
    (allocation) => ({
      id: num(allocation.id),
      ip: String(allocation.ip ?? "0.0.0.0"),
      alias: str(allocation.alias),
      port: num(allocation.port),
      assigned: Boolean(allocation.assigned),
    })
  )

  return {
    id: num(attributes.id),
    uuid: String(attributes.uuid ?? ""),
    identifier: String(attributes.identifier ?? ""),
    name: String(attributes.name ?? `Server ${attributes.id}`),
    description: str(attributes.description),
    status: str(attributes.status),
    suspended: Boolean(attributes.suspended),
    limits: {
      memory: num(limits.memory),
      swap: num(limits.swap),
      disk: num(limits.disk),
      io: num(limits.io),
      cpu: num(limits.cpu),
      threads: str(limits.threads),
    },
    feature_limits: {
      databases: num(featureLimits.databases),
      allocations: num(featureLimits.allocations),
      backups: num(featureLimits.backups),
    },
    owner_id: num(attributes.user),
    owner_name: owner ? String(owner.username ?? "") : null,
    owner_email: owner ? String(owner.email ?? "") : null,
    node_id: num(attributes.node),
    node_name: node ? String(node.name ?? "") : null,
    egg_id: num(attributes.egg),
    egg_name: egg ? String(egg.name ?? "") : null,
    allocation_id:
      attributes.allocation === null || attributes.allocation === undefined
        ? null
        : num(attributes.allocation),
    allocations,
    installed: num(container.installed) === 1,
    image: String(container.image ?? ""),
    startup: String(container.startup_command ?? ""),
    created_at: str(attributes.created_at),
    updated_at: str(attributes.updated_at),
  }
}

export const listSNodeServers = async (): Promise<SNodeServerInfo[]> => {
  const rows = await listAll<Record<string, unknown>>("/servers", {
    include: "user,node,egg,allocations",
  })
  return rows.map(mapServer)
}

export const getSNodeServer = async (
  id: number
): Promise<SNodeServerInfo> => {
  const payload = await snodeRequest<JsonItemResponse>(
    withQuery(`/servers/${id}`, {
      include: "user,node,egg,allocations",
    })
  )
  return mapServer((payload.attributes ?? {}) as Record<string, unknown>)
}

export type SNodeCreateServerPayload = {
  external_id?: string
  name: string
  description?: string
  user: number
  egg: number
  docker_image?: string
  startup?: string
  environment: Record<string, string>
  skip_scripts?: boolean
  oom_killer?: boolean
  limits: {
    memory: number
    swap: number
    disk: number
    io: number
    threads: string | null
    cpu: number
  }
  feature_limits: {
    databases: number
    allocations: number
    backups: number
  }
  allocation: {
    default: number
    additional?: number[]
  }
  start_on_completion?: boolean
}

export const createSNodeServer = async (
  payload: SNodeCreateServerPayload
): Promise<SNodeServerInfo> => {
  const response = await snodeRequest<JsonItemResponse>("/servers", {
    method: "POST",
    body: JSON.stringify(payload),
  })
  return mapServer((response.attributes ?? {}) as Record<string, unknown>)
}

export const suspendSNodeServer = async (id: number) => {
  await snodeRequest<void>(`/servers/${id}/suspend`, { method: "POST" })
}

export const unsuspendSNodeServer = async (id: number) => {
  await snodeRequest<void>(`/servers/${id}/unsuspend`, { method: "POST" })
}

export const reinstallSNodeServer = async (id: number) => {
  await snodeRequest<void>(`/servers/${id}/reinstall`, { method: "POST" })
}

export const deleteSNodeServer = async (id: number) => {
  await snodeRequest<void>(`/servers/${id}/force`, { method: "DELETE" })
}
