import type {
  CloudFileRecord,
  CloudFileSnapshot,
  CloudOptionLink,
} from "../service"

export type SerializedCloudFile = {
  id: string
  name: string
  name_file: string
  version: string
  size: number
  format: string
  mime_type: string
  upload_at: Date | string
  is_active: boolean
  archived_at: Date | string | null
  created_at?: Date | string
  updated_at?: Date | string
  product_eligible: string[]
  option_eligible: CloudOptionLink[]
  blocked_user: string[]
  has_file: boolean
}

export const serializeCloudFile = (
  file: CloudFileRecord,
  productIds: string[] = [],
  blockedUserIds: string[] = [],
  optionEligible: CloudOptionLink[] = []
): SerializedCloudFile => ({
  id: file.id,
  name: file.name,
  name_file: file.name_file,
  version: file.version,
  size: Number(file.size),
  format: file.format,
  mime_type: file.mime_type,
  upload_at: file.upload_at,
  is_active: file.is_active,
  archived_at: file.archived_at ?? null,
  created_at: file.created_at,
  updated_at: file.updated_at,
  product_eligible: productIds,
  option_eligible: optionEligible,
  blocked_user: blockedUserIds,
  has_file: Boolean(file.storage_key),
})

export const serializeCloudHistory = (entry: {
  id: string
  file_id: string
  action: string
  actor_id?: string | null
  actor_name?: string | null
  before?: CloudFileSnapshot | Record<string, unknown> | null
  after?: CloudFileSnapshot | Record<string, unknown> | null
  created_at?: Date | string
}) => ({
  id: entry.id,
  file_id: entry.file_id,
  action: entry.action,
  actor_id: entry.actor_id ?? null,
  actor_name: entry.actor_name ?? null,
  before: entry.before ?? null,
  after: entry.after ?? null,
  created_at: entry.created_at ?? null,
})
