import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { serializeMonitoringReport } from "../../../../modules/agent/utils/serialize"
import { getAgentService } from "../../agent/utils"

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const agentService = getAgentService(req)
  const rawLimit = (req.query as Record<string, unknown> | undefined)?.limit
  const parsed = Number(rawLimit ?? 20)
  const limit = Number.isFinite(parsed)
    ? Math.min(Math.max(Math.trunc(parsed), 1), 100)
    : 20

  const reports = await agentService.listRecentReports(limit)

  res.json({
    reports: reports.map((report) => serializeMonitoringReport(report)),
  })
}
