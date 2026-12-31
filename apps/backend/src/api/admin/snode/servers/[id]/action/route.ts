import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import type SNodeModuleService from "../../../../../../modules/snode/service"
import type { SNodeServerRecord } from "../../../../../../modules/snode/service"
import {
  deleteSNodeServer,
  reinstallSNodeServer,
  suspendSNodeServer,
  unsuspendSNodeServer,
} from "../../../../../../modules/snode/utils/snode-api"
import { getSNodeService, parseSNodeText, readSNodeBody } from "../../../utils"

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  const service = getSNodeService(req)
  const params = (req.params ?? {}) as Record<string, string>
  const id = Number(params.id)
  if (!Number.isInteger(id) || id <= 0) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "ID server SNode tidak valid."
    )
  }

  const action = parseSNodeText(readSNodeBody(req).action).toLowerCase()
  let message = ""

  switch (action) {
    case "suspend":
      await suspendSNodeServer(id)
      message = "Server berhasil di-suspend di SNode."
      break
    case "unsuspend":
      await unsuspendSNodeServer(id)
      message = "Server berhasil di-unsuspend di SNode."
      break
    case "reinstall":
      await reinstallSNodeServer(id)
      message = "Reinstall server dimulai di SNode."
      break
    case "delete":
      await deleteSNodeServer(id)
      await removeLocalRecord(service, id)
      message = "Server berhasil dihapus dari SNode."
      break
    default:
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Aksi tidak dikenal. Gunakan suspend, unsuspend, reinstall, atau delete."
      )
  }

  res.json({ ok: true, id, action, message })
}

const removeLocalRecord = async (service: SNodeModuleService, id: number) => {
  const records = (await service.listSNodeServers()) as SNodeServerRecord[]
  const matching = records.filter((record) => record.snode_server_id === id)
  if (matching.length) {
    await service.deleteSNodeServers(matching.map((record) => record.id))
  }
}
