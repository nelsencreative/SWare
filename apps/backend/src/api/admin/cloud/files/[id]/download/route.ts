import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import CloudModuleService, {
  CLOUD_MODULE,
} from "../../../../../../modules/cloud/service"
import { sanitizeDisplayFilename } from "../../../../../../lib/file-validation"
import { createStorageReadStream } from "../../../../../../lib/storage"

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const fileId = req.params.id
  const cloudService = req.scope.resolve<CloudModuleService>(CLOUD_MODULE)
  const file = await cloudService.getFileRecord(fileId)

  if (!file || !file.storage_key) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      "File cloud storage tidak ditemukan."
    )
  }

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
