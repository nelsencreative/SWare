import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import type {
  SNodePresetRecord,
  SNodeServerRecord,
} from "../../../../modules/snode/service"
import {
  createSNodeServer,
  getSNodeEnv,
  listSNodeAllocations,
  listSNodeEggs,
  listSNodeNodes,
  listSNodeUsers,
  type SNodeAllocation,
  type SNodeCreateServerPayload,
  type SNodeEgg,
  type SNodeNode,
} from "../../../../modules/snode/utils/snode-api"
import {
  getSNodeService,
  parseSNodeInt,
  parseSNodeOptionalText,
  parseSNodeText,
  readSNodeBody,
} from "../utils"

const DEFAULT_EXPIRY_DAYS = 30
const DAY_MS = 24 * 60 * 60 * 1000

type NumberRule = {
  min: number
  max: number
  required?: boolean
  fallback?: number
}

const parseLimits = (
  body: Record<string, unknown>,
  preset: SNodePresetRecord | null
) => {
  const raw =
    body.limits && typeof body.limits === "object" && !Array.isArray(body.limits)
      ? (body.limits as Record<string, unknown>)
      : {}

  const readNumber = (
    key: string,
    label: string,
    rule: NumberRule,
    presetValue?: number
  ) => {
    const value = raw[key]
    if (value !== undefined && value !== null && value !== "") {
      return parseSNodeInt(value, label, { min: rule.min, max: rule.max })
    }
    if (presetValue !== undefined && presetValue !== null) {
      return presetValue
    }
    if (rule.required) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        `${label} wajib diisi.`
      )
    }
    return rule.fallback ?? rule.min
  }

  const threadsRaw =
    raw.threads !== undefined
      ? parseSNodeOptionalText(raw.threads)
      : (preset?.threads ?? null)
  if (threadsRaw && !/^[0-9-,]+$/.test(threadsRaw)) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "CPU threads hanya boleh berisi angka, koma, dan tanda hubung (contoh: 0-2)."
    )
  }

  return {
    memory: readNumber(
      "memory",
      "Memory (MB)",
      { min: 0, max: 10_000_000, required: true },
      preset?.memory
    ),
    cpu: readNumber(
      "cpu",
      "CPU (%)",
      { min: 0, max: 100_000, required: true },
      preset?.cpu
    ),
    disk: readNumber(
      "disk",
      "Disk (MB)",
      { min: 0, max: 100_000_000, required: true },
      preset?.disk
    ),
    swap: readNumber(
      "swap",
      "Swap (MB)",
      { min: -1, max: 1_000_000, fallback: 0 },
      preset?.swap
    ),
    io: readNumber(
      "io",
      "IO weight",
      { min: 1, max: 1000, fallback: 500 },
      preset?.io
    ),
    threads: threadsRaw,
  }
}

const parseFeatureLimits = (
  body: Record<string, unknown>,
  preset: SNodePresetRecord | null
) => {
  const raw =
    body.feature_limits &&
    typeof body.feature_limits === "object" &&
    !Array.isArray(body.feature_limits)
      ? (body.feature_limits as Record<string, unknown>)
      : {}

  const readNumber = (
    key: string,
    label: string,
    presetValue?: number
  ) => {
    const value = raw[key]
    if (value !== undefined && value !== null && value !== "") {
      return parseSNodeInt(value, label, { min: 0, max: 1000 })
    }
    return presetValue ?? 0
  }

  return {
    databases: readNumber(
      "databases",
      "Database limit",
      preset?.database_limit
    ),
    allocations: readNumber(
      "allocations",
      "Allocation limit",
      preset?.allocation_limit
    ),
    backups: readNumber("backups", "Backup limit", preset?.backup_limit),
  }
}

const parseEnvironment = (value: unknown) => {
  const environment: Record<string, string> = {}
  if (value && typeof value === "object" && !Array.isArray(value)) {
    for (const [key, entry] of Object.entries(
      value as Record<string, unknown>
    )) {
      const name = key.trim()
      if (!name) continue
      environment[name] = entry === null || entry === undefined ? "" : String(entry)
    }
  }
  return environment
}

const defaultEnvironment = (egg: SNodeEgg) => {
  const environment: Record<string, string> = {}
  for (const variable of egg.variables) {
    environment[variable.env_variable] = variable.default_value ?? ""
  }
  return environment
}

const findFreeAllocationNode = async (nodes: SNodeNode[]) => {
  const candidates = [...nodes].sort(
    (a, b) =>
      Number(a.maintenance_mode) - Number(b.maintenance_mode) ||
      Number(b.public) - Number(a.public) ||
      a.id - b.id
  )
  for (const node of candidates) {
    const allocations = await listSNodeAllocations(node.id)
    const free = allocations
      .filter((allocation) => !allocation.assigned)
      .sort((a, b) => a.id - b.id)
    if (free.length) {
      return { node, allocation: free[0] }
    }
  }
  return null
}

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  const service = getSNodeService(req)
  const logger = req.scope.resolve(ContainerRegistrationKeys.LOGGER)
  const body = readSNodeBody(req)
  const mode = parseSNodeText(body.mode).toLowerCase() === "manual" ? "manual" : "quick"

  const name = parseSNodeText(body.name)
  if (!name) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Nama server wajib diisi."
    )
  }
  if (name.length > 255) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Nama server maksimal 255 karakter."
    )
  }

  const ownerId = parseSNodeInt(
    body.owner_id ?? body.owner,
    "Owner",
    { min: 1 }
  )
  const presetId = parseSNodeOptionalText(body.preset_id)
  const expiryDays = parseSNodeInt(
    body.expiry_days ?? DEFAULT_EXPIRY_DAYS,
    "Masa aktif (hari)",
    { min: 1, max: 3650 }
  )
  const description = parseSNodeText(body.description)

  const env = getSNodeEnv()
  if (!env.configured) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Integrasi SNode belum dikonfigurasi. Set SNODE_API_URL dan SNODE_API_KEY di environment backend SWare."
    )
  }

  let preset: SNodePresetRecord | null = null
  if (presetId) {
    const presets = (await service.listSNodePresets()) as SNodePresetRecord[]
    preset = presets.find((item) => item.id === presetId) ?? null
    if (!preset) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        "Preset yang dipilih tidak ditemukan."
      )
    }
  }

  if (mode === "quick" && !preset) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Pilih preset terlebih dahulu untuk membuat server cepat."
    )
  }

  const [eggs, users] = await Promise.all([
    listSNodeEggs(),
    listSNodeUsers(),
  ])
  const owner = users.find((user) => user.id === ownerId)
  if (!owner) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      "Owner tidak ditemukan di SNode."
    )
  }

  let egg: SNodeEgg | null = null
  if (mode === "quick") {
    egg =
      eggs.find(
        (item) =>
          item.name.trim().toLowerCase() === env.defaultEggName.toLowerCase()
      ) ??
      eggs.find((item) => /node\.?js/i.test(item.name)) ??
      null
    if (!egg) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `Egg default "${env.defaultEggName}" tidak ditemukan di SNode.`
      )
    }
  } else {
    const eggId = parseSNodeInt(body.egg_id, "Egg", { min: 1 })
    egg = eggs.find((item) => item.id === eggId) ?? null
    if (!egg) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        "Egg tidak ditemukan di SNode."
      )
    }
  }

  const limits = parseLimits(body, preset)
  const featureLimits = parseFeatureLimits(body, preset)

  let nodeId: number
  let nodeName: string
  let primaryAllocationId: number
  const additionalAllocations: number[] = []

  if (mode === "quick") {
    const nodes = await listSNodeNodes()
    const picked = await findFreeAllocationNode(nodes)
    if (!picked) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Tidak ada allocation yang belum terpakai di node mana pun."
      )
    }
    nodeId = picked.node.id
    nodeName = picked.node.name
    primaryAllocationId = picked.allocation.id
  } else {
    nodeId = parseSNodeInt(body.node_id, "Node", { min: 1 })
    const nodes = await listSNodeNodes()
    const node = nodes.find((item) => item.id === nodeId)
    if (!node) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        "Node tidak ditemukan di SNode."
      )
    }
    nodeId = node.id
    nodeName = node.name

    const primaryRaw =
      body.primary_allocation_id ?? body.allocation_id
    primaryAllocationId = parseSNodeInt(
      primaryRaw,
      "Primary allocation",
      { min: 1 }
    )

    const allocations = await listSNodeAllocations(nodeId)
    const byId = new Map<number, SNodeAllocation>(
      allocations.map((allocation) => [allocation.id, allocation])
    )
    const primary = byId.get(primaryAllocationId)
    if (!primary) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Primary allocation tidak ditemukan pada node yang dipilih."
      )
    }
    if (primary.assigned) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Primary allocation sudah dipakai server lain."
      )
    }

    const additionalRaw = Array.isArray(body.additional_allocations)
      ? body.additional_allocations
      : []
    const seen = new Set<number>([primaryAllocationId])
    for (const raw of additionalRaw) {
      const allocationId = parseSNodeInt(
        raw,
        "Additional allocation",
        { min: 1 }
      )
      if (seen.has(allocationId)) continue
      seen.add(allocationId)
      const allocation = byId.get(allocationId)
      if (!allocation) {
        throw new MedusaError(
          MedusaError.Types.INVALID_DATA,
          `Additional allocation ${allocationId} tidak ada di node yang dipilih.`
        )
      }
      if (allocation.assigned) {
        throw new MedusaError(
          MedusaError.Types.INVALID_DATA,
          `Additional allocation ${allocationId} sudah dipakai server lain.`
        )
      }
      additionalAllocations.push(allocationId)
    }
  }

  const environment = {
    ...defaultEnvironment(egg),
    ...parseEnvironment(body.environment),
  }

  const dockerImage =
    parseSNodeOptionalText(body.docker_image) ?? (egg.docker_image || undefined)
  const startup =
    parseSNodeOptionalText(body.startup) ?? (egg.startup || undefined)

  const payload: SNodeCreateServerPayload = {
    name,
    description: description || undefined,
    user: ownerId,
    egg: egg.id,
    docker_image: dockerImage,
    startup,
    environment,
    oom_killer: false,
    limits,
    feature_limits: featureLimits,
    allocation: {
      default: primaryAllocationId,
      ...(additionalAllocations.length
        ? { additional: additionalAllocations }
        : {}),
    },
    start_on_completion: false,
  }

  const created = await createSNodeServer(payload)
  const expiresAt = new Date(Date.now() + expiryDays * DAY_MS)
  const actorId =
    (req as unknown as { auth_context?: { actor_id?: string | null } })
      .auth_context?.actor_id ?? null

  try {
    await service.createSNodeServers({
      snode_server_id: created.id,
      name: created.name || name,
      owner_id: ownerId,
      owner_name: owner.username,
      owner_email: owner.email,
      node_id: nodeId,
      node_name: nodeName,
      preset_id: preset?.id ?? null,
      preset_name: preset?.name ?? null,
      expires_at: expiresAt,
      expiry_days: expiryDays,
      expired_suspended_at: null,
      created_by: actorId,
    } as never)
  } catch (error) {
    logger.warn(
      `SNode server ${created.id} dibuat, tetapi metadata lokal SWare gagal disimpan: ${
        error instanceof Error ? error.message : String(error)
      }`
    )
  }

  res.status(201).json({
    ok: true,
    server: {
      id: created.id,
      name: created.name || name,
      owner_id: ownerId,
      node_id: nodeId,
      egg_id: egg.id,
      primary_allocation_id: primaryAllocationId,
      additional_allocations: additionalAllocations,
    },
    preset: preset
      ? { id: preset.id, name: preset.name }
      : null,
    expires_at: expiresAt.toISOString(),
    expiry_days: expiryDays,
  })
}
