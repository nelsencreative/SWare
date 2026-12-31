import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { assertValidQrisPayload } from "../../../../../modules/qris/utils/qris-payload"
import { generateQrisSvg } from "../../../../../modules/qris/utils/qris-svg"

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  const body = (req as MedusaRequest & {
    validatedBody: { default_qris_payload: string }
  }).validatedBody

  assertValidQrisPayload(body.default_qris_payload)

  res.json({
    preview_svg: generateQrisSvg(body.default_qris_payload),
  })
}
