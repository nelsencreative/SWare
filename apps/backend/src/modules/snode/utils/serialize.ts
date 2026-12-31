import type { SNodePresetRecord, SNodeServerRecord } from "../service"
import type { SNodeServerInfo } from "./snode-api"

export type SNodePresetInput = {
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
}

export type SNodeConditionTone = "success" | "warning" | "danger" | "neutral"

export const serializeSNodePreset = (preset: SNodePresetRecord) => ({
  id: preset.id,
  name: preset.name,
  description: preset.description ?? null,
  memory: preset.memory,
  cpu: preset.cpu,
  disk: preset.disk,
  swap: preset.swap,
  io: preset.io,
  threads: preset.threads ?? null,
  allocation_limit: preset.allocation_limit,
  backup_limit: preset.backup_limit,
  database_limit: preset.database_limit,
  created_at: preset.created_at ?? null,
  updated_at: preset.updated_at ?? null,
})

export const serializeSNodeServerRecord = (record: SNodeServerRecord) => ({
  id: record.id,
  snode_server_id: record.snode_server_id,
  name: record.name,
  owner_id: record.owner_id ?? null,
  owner_name: record.owner_name ?? null,
  owner_email: record.owner_email ?? null,
  node_id: record.node_id ?? null,
  node_name: record.node_name ?? null,
  preset_id: record.preset_id ?? null,
  preset_name: record.preset_name ?? null,
  expires_at: record.expires_at ?? null,
  expiry_days: record.expiry_days ?? null,
  expired_suspended_at: record.expired_suspended_at ?? null,
  created_by: record.created_by ?? null,
  created_at: record.created_at ?? null,
  updated_at: record.updated_at ?? null,
})

export const resolveSNodeCondition = (server: SNodeServerInfo) => {
  if (server.suspended || server.status === "suspended") {
    return { label: "Suspended", tone: "danger" as SNodeConditionTone }
  }
  if (server.status === "installing") {
    return { label: "Installing", tone: "warning" as SNodeConditionTone }
  }
  if (server.status === "install_failed") {
    return { label: "Install failed", tone: "danger" as SNodeConditionTone }
  }
  if (server.status === "reinstall_failed") {
    return { label: "Reinstall failed", tone: "danger" as SNodeConditionTone }
  }
  if (server.status === "restoring_backup") {
    return { label: "Restoring backup", tone: "warning" as SNodeConditionTone }
  }
  if (!server.installed) {
    return { label: "Installing", tone: "warning" as SNodeConditionTone }
  }
  if (server.status) {
    return { label: server.status, tone: "neutral" as SNodeConditionTone }
  }
  return { label: "Active", tone: "success" as SNodeConditionTone }
}

const normalizeThreads = (value: string | null | undefined) =>
  String(value ?? "").trim()

const findMatchingPreset = (
  server: SNodeServerInfo,
  presets: SNodePresetRecord[]
): SNodePresetRecord | null => {
  const limits = server.limits
  const features = server.feature_limits
  return (
    presets.find(
      (preset) =>
        preset.memory === limits.memory &&
        preset.cpu === limits.cpu &&
        preset.disk === limits.disk &&
        preset.swap === limits.swap &&
        preset.io === limits.io &&
        normalizeThreads(preset.threads) === normalizeThreads(limits.threads) &&
        preset.allocation_limit === features.allocations &&
        preset.backup_limit === features.backups &&
        preset.database_limit === features.databases
    ) ?? null
  )
}

export const buildSNodeServerAdminView = (
  server: SNodeServerInfo,
  record: SNodeServerRecord | undefined,
  presets: SNodePresetRecord[]
) => {
  const matched = findMatchingPreset(server, presets)
  const presetName =
    record?.preset_name ?? (matched ? matched.name : "Custom")
  const presetId = record?.preset_id ?? (matched ? matched.id : null)
  const primaryAllocation =
    server.allocations.find(
      (allocation) => allocation.id === server.allocation_id
    ) ?? server.allocations[0]
  const expiresAt = record?.expires_at ?? null

  return {
    id: server.id,
    uuid: server.uuid,
    identifier: server.identifier,
    name: server.name,
    description: server.description ?? "",
    suspended: Boolean(server.suspended || server.status === "suspended"),
    condition: resolveSNodeCondition(server),
    owner: {
      id: server.owner_id,
      username: server.owner_name ?? record?.owner_name ?? "-",
      email: server.owner_email ?? record?.owner_email ?? "",
    },
    node: {
      id: server.node_id,
      name: server.node_name ?? record?.node_name ?? "-",
    },
    egg: {
      id: server.egg_id,
      name: server.egg_name ?? "-",
    },
    allocation: primaryAllocation
      ? `${primaryAllocation.alias || primaryAllocation.ip}:${primaryAllocation.port}`
      : "-",
    limits: server.limits,
    feature_limits: server.feature_limits,
    preset: {
      id: presetId,
      name: presetName,
    },
    expires_at: expiresAt,
    expiry_days: record?.expiry_days ?? null,
    expired: expiresAt ? new Date(expiresAt).getTime() <= Date.now() : false,
    created_at: server.created_at,
  }
}
