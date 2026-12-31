import { z } from "@medusajs/framework/zod"

export const AdminUpdateCloudFileStatusBody = z.object({
  is_active: z.boolean(),
})
