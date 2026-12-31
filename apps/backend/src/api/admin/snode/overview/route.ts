import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type {
  SNodePresetRecord,
  SNodeServerRecord,
} from "../../../../modules/snode/service"
import {
  buildSNodeServerAdminView,
  serializeSNodePreset,
} from "../../../../modules/snode/utils/serialize"
import {
  getSNodeEnv,
  listSNodeEggs,
  listSNodeNodes,
  listSNodeServers,
  listSNodeUsers,
  type SNodeEgg,
  type SNodeNode,
  type SNodeServerInfo,
  type SNodeUser,
} from "../../../../modules/snode/utils/snode-api"
import { getSNodeService } from "../utils"

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const service = getSNodeService(req)
  const env = getSNodeEnv()

  const [presetRows, serverRecords] = await Promise.all([
    service.listSNodePresets() as Promise<SNodePresetRecord[]>,
    service.listSNodeServers() as Promise<SNodeServerRecord[]>,
  ])
  const presets = [...presetRows].sort((a, b) =>
    a.name.localeCompare(b.name, "id")
  )

  let nodes: SNodeNode[] = []
  let users: SNodeUser[] = []
  let eggs: SNodeEgg[] = []
  let servers: SNodeServerInfo[] = []
  let error: string | null = null

  if (!env.configured) {
    error =
      "SNODE_API_KEY belum diatur. Tambahkan SNODE_API_URL dan SNODE_API_KEY di environment backend SWare."
  } else {
    try {
      ;[nodes, users, eggs, servers] = await Promise.all([
        listSNodeNodes(),
        listSNodeUsers(),
        listSNodeEggs(),
        listSNodeServers(),
      ])
    } catch (err) {
      error =
        err instanceof Error ? err.message : "Gagal terhubung ke SNode."
    }
  }

  const recordsById = new Map(
    serverRecords.map((record) => [record.snode_server_id, record])
  )
  const serverViews = servers
    .map((server) =>
      buildSNodeServerAdminView(
        server,
        recordsById.get(server.id),
        presets
      )
    )
    .sort((a, b) => b.id - a.id)

  const defaultEgg =
    eggs.find(
      (egg) =>
        egg.name.trim().toLowerCase() === env.defaultEggName.toLowerCase()
    ) ??
    eggs.find((egg) => /node\.?js/i.test(egg.name)) ??
    eggs[0] ??
    null

  res.json({
    configured: env.configured,
    panel_url: env.panelUrl,
    default_egg_name: env.defaultEggName,
    error,
    presets: presets.map(serializeSNodePreset),
    servers: serverViews,
    nodes,
    users,
    eggs,
    defaults: {
      egg_id: defaultEgg?.id ?? null,
      node_id: nodes[0]?.id ?? null,
    },
  })
}
