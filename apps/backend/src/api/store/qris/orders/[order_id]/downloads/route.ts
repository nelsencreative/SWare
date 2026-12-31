import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { getAuthorizedOrder } from "../../../utils/authorize-order"
import { getOrderDownloadContext } from "../../../utils/downloads"

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const orderId = req.params.order_id
  const order = await getAuthorizedOrder(req, orderId)
  const context = await getOrderDownloadContext(req, order)

  const accessible = context.files.filter((entry) => !entry.blocked)
  const blocked = context.files.some((entry) => entry.blocked)

  res.json({
    blocked,
    files: accessible.map(({ file }) => ({
      id: file.id,
      name: file.name,
      version: file.version,
      format: file.format,
      size: Number(file.size),
    })),
  })
}
