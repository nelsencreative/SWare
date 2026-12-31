import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { listSNodeAllocations } from "../../../../modules/snode/utils/snode-api"
import { parseSNodeInt } from "../utils"

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const query = (req.query ?? {}) as Record<string, unknown>
  const nodeId = parseSNodeInt(query.node_id, "Node ID", { min: 1 })
  const allocations = await listSNodeAllocations(nodeId)
  res.json({ allocations })
}
