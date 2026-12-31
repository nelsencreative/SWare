import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { getAuthorizedOrder } from "../../../../utils/authorize-order"
import { assertCloudFileAccess } from "../../../../utils/downloads"
import { sanitizeDisplayFilename } from "../../../../../../../lib/file-validation"
import { createStorageReadStream } from "../../../../../../../lib/storage"

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const orderId = req.params.order_id
  const fileId = req.params.file_id
  const order = await getAuthorizedOrder(req, orderId)
  const file = await assertCloudFileAccess(req, order, fileId)

  const filename = sanitizeDisplayFilename(file.name_file || file.name)
  res.setHeader("Content-Type", "application/octet-stream")
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${filename.replace(/"/g, "")}"`
  )
  res.setHeader("Cache-Control", "private, no-store")

  const stream = createStorageReadStream(file.storage_key)
  stream.on("error", () => {
    if (!res.headersSent) {
      res.status(404).json({ message: "File tidak ditemukan." })
    } else {
      res.end()
    }
  })
  stream.pipe(res)
}
