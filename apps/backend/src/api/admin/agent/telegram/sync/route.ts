import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { syncTelegramSnapshot } from "../../../../../modules/agent/utils/telegram-sync"

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  try {
    const result = await syncTelegramSnapshot(req.scope)
    if (!result.sent && !result.skipped) {
      res.status(502).json(result)
      return
    }
    res.json(result)
  } catch (error) {
    res.status(502).json({
      sent: false,
      skipped: false,
      error:
        error instanceof Error
          ? error.message
          : "Gagal sinkronisasi snapshot Telegram.",
    })
  }
}
