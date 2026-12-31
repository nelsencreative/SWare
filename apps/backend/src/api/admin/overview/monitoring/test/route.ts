import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { dispatchMonitoringEvent } from "../../../../../modules/agent/utils/monitoring"

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  try {
    const result = await dispatchMonitoringEvent(
      req.scope,
      {
        event_type: "monitoring.test",
        severity: "info",
        title: "Tes Smart Monitoring",
        summary:
          "Tes koneksi Smart Monitoring dari dashboard SWare. Jika laporan ini diterima admin, konfigurasi AI Agent dan webhook n8n sudah berjalan.",
        action: { label: "Buka Overview", path: "/app/overview" },
        payload: {
          entity_key: `test:${Date.now()}`,
          details: [
            "Tes manual dipicu dari dashboard admin",
            "Periksa apakah pesan Telegram diterima melalui workflow n8n",
          ],
        },
      },
      { force: true }
    )
    res.json(result)
  } catch (error) {
    res.status(502).json({
      message:
        error instanceof Error
          ? error.message
          : "Gagal mengirim tes Smart Monitoring.",
    })
  }
}
