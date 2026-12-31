import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { scanStockMonitoring } from "../../../../../modules/agent/utils/monitoring"

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  const result = await scanStockMonitoring(req.scope)
  res.json(result)
}
