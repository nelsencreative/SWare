import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import CloudModuleService, {
  CLOUD_MODULE,
} from "../../../../../../modules/cloud/service"
import { serializeCloudFile } from "../../../../../../modules/cloud/utils/serialize"
import { getAdminActor } from "../../../../../utils/actor"
import { updateCloudFileWorkflow } from "../../../../../../workflows/cloud/cloud-file-workflows"

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  const fileId = req.params.id
  const body = (req as MedusaRequest & {
    validatedBody: { is_active: boolean }
  }).validatedBody
  const cloudService = req.scope.resolve<CloudModuleService>(CLOUD_MODULE)
  const existing = await cloudService.getFileRecord(fileId)

  if (!existing || existing.archived_at) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      "File cloud storage tidak ditemukan."
    )
  }

  const actor = await getAdminActor(req)
  await updateCloudFileWorkflow(req.scope).run({
    input: {
      file_id: fileId,
      changes: { is_active: body.is_active },
      actor,
    },
  })

  const record = await cloudService.getFileRecord(fileId)
  const links = await cloudService.getFileLinkIds(fileId)

  res.json({
    file: record
      ? serializeCloudFile(
          record,
          links.productIds,
          links.blockedUserIds,
          links.optionEligible
        )
      : null,
  })
}
