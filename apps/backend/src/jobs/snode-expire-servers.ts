import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import type SNodeModuleService from "../modules/snode/service"
import type { SNodeServerRecord } from "../modules/snode/service"
import { SNODE_MODULE } from "../modules/snode/service"
import {
  getSNodeEnv,
  getSNodeServer,
  suspendSNodeServer,
} from "../modules/snode/utils/snode-api"

export default async function snodeExpireServersJob(container: MedusaContainer) {
  const env = getSNodeEnv()
  if (!env.configured) return

  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const service = container.resolve<SNodeModuleService>(SNODE_MODULE)
  const records = (await service.listSNodeServers()) as SNodeServerRecord[]
  const now = Date.now()
  const due = records.filter((record) => {
    if (record.expired_suspended_at) return false
    if (!record.expires_at) return false
    const expiresAt = new Date(record.expires_at).getTime()
    return Number.isFinite(expiresAt) && expiresAt <= now
  })

  for (const record of due) {
    try {
      const server = await getSNodeServer(record.snode_server_id)
      if (server.suspended || server.status === "suspended") {
        await service.updateSNodeServers({
          id: record.id,
          expired_suspended_at: new Date(),
        } as never)
        continue
      }
      await suspendSNodeServer(record.snode_server_id)
      await service.updateSNodeServers({
        id: record.id,
        expired_suspended_at: new Date(),
      } as never)
      logger.info(
        `SNode server ${record.name} (#${record.snode_server_id}) di-suspend otomatis karena masa aktif habis.`
      )
    } catch (error) {
      logger.error(
        `Gagal auto-suspend SNode server #${record.snode_server_id}: ${
          error instanceof Error ? error.message : String(error)
        }`
      )
    }
  }
}

export const config = {
  name: "snode-expire-servers",
  schedule: "*/15 * * * *",
}
