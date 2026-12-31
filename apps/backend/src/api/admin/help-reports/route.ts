import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { serializeHelpReport } from "../../../modules/feedback/utils/serialize"
import { getFeedbackService } from "../../store/feedback/utils"

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const service = getFeedbackService(req)
  const reports = await service.listReportsNewest(300)

  res.json({
    reports: reports.map((report) => serializeHelpReport(report)),
  })
}
