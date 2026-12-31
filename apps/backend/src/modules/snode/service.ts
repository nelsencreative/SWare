import { MedusaService } from "@medusajs/framework/utils"
import { SNodePreset, SNodeServer } from "./models"

export const SNODE_MODULE = "snode"

export type SNodePresetRecord = {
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
  created_at?: Date | string
  updated_at?: Date | string
}

export type SNodeServerRecord = {
  id: string
  snode_server_id: number
  name: string
  owner_id: number | null
  owner_name: string | null
  owner_email: string | null
  node_id: number | null
  node_name: string | null
  preset_id: string | null
  preset_name: string | null
  expires_at: Date | string | null
  expiry_days: number | null
  expired_suspended_at: Date | string | null
  created_by: string | null
  created_at?: Date | string
  updated_at?: Date | string
}

class SNodeModuleService extends MedusaService({
  SNodePreset,
  SNodeServer,
}) {}

export default SNodeModuleService
