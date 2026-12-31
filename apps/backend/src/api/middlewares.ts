import {
  configureStoreSearch,
  defineMiddlewares,
  validateAndTransformBody,
} from "@medusajs/framework/http"
import { authenticate } from "@medusajs/framework/http"
import {
  AdminPreviewQrisPayloadBody,
  AdminUpdateQrisPaymentNoteBody,
  AdminUpdateQrisPaymentStatusBody,
  AdminUpdateQrisSettingsBody,
} from "./admin/qris/validators"
import { AdminUpdateCloudFileStatusBody } from "./admin/cloud/validators"
import { singleFileUploadMiddleware, multiFileUploadMiddleware } from "./utils/upload"
import {
  MAX_CLOUD_FILE_SIZE,
  MAX_HUB_IMAGE_SIZE,
  MAX_PAYMENT_PROOF_SIZE,
} from "../lib/file-validation"

const optionalCustomerAuth = authenticate("customer", ["session", "bearer"], {
  allowUnauthenticated: true,
})

export default defineMiddlewares({
  routes: [
    {
      method: ["POST"],
      matcher: "/store/search",
      middlewares: [
        configureStoreSearch({
          allowed_indexes: {
            product: true,
          },
        }),
      ],
    },
    {
      method: ["POST"],
      matcher: "/admin/qris/settings",
      middlewares: [validateAndTransformBody(AdminUpdateQrisSettingsBody)],
    },
    {
      method: ["POST"],
      matcher: "/admin/qris/settings/preview",
      middlewares: [validateAndTransformBody(AdminPreviewQrisPayloadBody)],
    },
    {
      method: ["POST"],
      matcher: "/admin/qris/orders/:order_id/status",
      middlewares: [
        validateAndTransformBody(AdminUpdateQrisPaymentStatusBody),
      ],
    },
    {
      method: ["POST"],
      matcher: "/admin/qris/orders/:order_id/note",
      middlewares: [
        validateAndTransformBody(AdminUpdateQrisPaymentNoteBody),
      ],
    },
    {
      method: ["GET"],
      matcher: "/store/qris/orders/:order_id",
      middlewares: [
        authenticate("customer", ["session", "bearer"], {
          allowUnauthenticated: true,
        }),
      ],
    },
    {
      method: ["POST"],
      matcher: "/store/qris/orders/:order_id/cancel",
      middlewares: [optionalCustomerAuth],
    },
    {
      method: ["GET"],
      matcher: "/store/qris/orders/:order_id/proof",
      middlewares: [optionalCustomerAuth],
    },
    {
      method: ["DELETE"],
      matcher: "/store/qris/orders/:order_id/proof",
      middlewares: [optionalCustomerAuth],
    },
    {
      method: ["POST"],
      matcher: "/store/qris/orders/:order_id/proof",
      middlewares: [
        optionalCustomerAuth,
        singleFileUploadMiddleware(MAX_PAYMENT_PROOF_SIZE),
      ],
    },
    {
      method: ["POST"],
      matcher: "/store/qris/orders/:order_id/confirm",
      middlewares: [optionalCustomerAuth],
    },
    {
      method: ["GET"],
      matcher: "/store/qris/orders/:order_id/downloads",
      middlewares: [optionalCustomerAuth],
    },
    {
      method: ["GET"],
      matcher: "/store/qris/orders/:order_id/downloads/:file_id",
      middlewares: [optionalCustomerAuth],
    },
    {
      method: ["POST"],
      matcher: "/store/testimonials",
      middlewares: [
        authenticate("customer", ["session", "bearer"], {
          allowUnauthenticated: false,
        }),
      ],
    },
    {
      method: ["GET"],
      matcher: "/store/testimonials/order/:order_id",
      middlewares: [optionalCustomerAuth],
    },
    {
      method: ["GET", "POST"],
      matcher: "/store/help-reports",
      middlewares: [optionalCustomerAuth],
    },
    {
      method: ["POST"],
      matcher: "/admin/cloud/files",
      middlewares: [singleFileUploadMiddleware(MAX_CLOUD_FILE_SIZE)],
    },
    {
      method: ["POST"],
      matcher: "/admin/cloud/files/:id",
      middlewares: [singleFileUploadMiddleware(MAX_CLOUD_FILE_SIZE)],
    },
    {
      method: ["POST"],
      matcher: "/admin/cloud/files/:id/status",
      middlewares: [validateAndTransformBody(AdminUpdateCloudFileStatusBody)],
    },
    {
      method: ["POST"],
      matcher: "/admin/hub/projects",
      middlewares: [
        multiFileUploadMiddleware(
          [
            { name: "icon", maxCount: 1 },
            { name: "images", maxCount: 10 },
          ],
          MAX_HUB_IMAGE_SIZE
        ),
      ],
    },
    {
      method: ["POST"],
      matcher: "/admin/hub/projects/:id",
      middlewares: [
        multiFileUploadMiddleware(
          [
            { name: "icon", maxCount: 1 },
            { name: "images", maxCount: 10 },
          ],
          MAX_HUB_IMAGE_SIZE
        ),
      ],
    },
  ],
})
