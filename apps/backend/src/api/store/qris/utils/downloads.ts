import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import type { MedusaRequest } from "@medusajs/framework/http"
import CloudModuleService, {
  CLOUD_MODULE,
  type CloudFileRecord,
  type CloudOptionLink,
} from "../../../../modules/cloud/service"
import { QRIS_MODULE } from "../../../../modules/qris/constants"
import type QrisModuleService from "../../../../modules/qris/service"

export type OrderForAccess = {
  id: string
  customer_id?: string | null
}

type OrderItemForAccess = {
  product_id: string
  variant_id: string | null
}

const getOrderItemsForAccess = async (
  req: MedusaRequest,
  orderId: string
): Promise<OrderItemForAccess[]> => {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "order",
    fields: ["id", "items.product_id", "items.variant_id"],
    filters: { id: orderId },
  })
  const order = data[0] as
    | {
        items?: Array<{
          product_id?: string | null
          variant_id?: string | null
        } | null> | null
      }
    | undefined

  const seen = new Set<string>()
  const items: OrderItemForAccess[] = []

  for (const item of order?.items ?? []) {
    const productId = item?.product_id
    const variantId = item?.variant_id ?? null
    if (!productId) continue
    const key = `${productId}:${variantId ?? ""}`
    if (seen.has(key)) continue
    seen.add(key)
    items.push({ product_id: productId, variant_id: variantId })
  }

  return items
}

export const getOrderProductIds = async (
  req: MedusaRequest,
  orderId: string
): Promise<string[]> => {
  const items = await getOrderItemsForAccess(req, orderId)
  return Array.from(new Set(items.map((item) => item.product_id)))
}

const getVariantOptionValueMap = async (
  req: MedusaRequest,
  variantIds: string[]
): Promise<Map<string, Map<string, Set<string>>>> => {
  const result = new Map<string, Map<string, Set<string>>>()
  const uniqueIds = Array.from(new Set(variantIds.filter(Boolean)))
  if (!uniqueIds.length) {
    return result
  }

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "product_variant",
    fields: ["id", "options.id", "options.option_id"],
    filters: { id: uniqueIds },
  })

  for (const row of data as Array<{
    id?: string | null
    options?: Array<{ id?: string | null; option_id?: string | null } | null> | null
  }>) {
    if (!row?.id) continue
    const byOption = new Map<string, Set<string>>()
    for (const optionValue of row.options ?? []) {
      const optionId = optionValue?.option_id
      const valueId = optionValue?.id
      if (!optionId || !valueId) continue
      const set = byOption.get(optionId) ?? new Set<string>()
      set.add(valueId)
      byOption.set(optionId, set)
    }
    result.set(row.id, byOption)
  }

  return result
}

const fileMatchesOrderItems = (
  productIds: string[],
  optionEligible: CloudOptionLink[],
  orderItems: OrderItemForAccess[],
  variantOptions: Map<string, Map<string, Set<string>>>
): boolean => {
  const eligibleProducts = new Set(productIds)

  for (const item of orderItems) {
    if (!eligibleProducts.has(item.product_id)) {
      continue
    }

    const optionLinks = optionEligible.filter(
      (link) => link.product_id === item.product_id
    )

    if (!optionLinks.length) {
      return true
    }

    if (!item.variant_id) {
      continue
    }

    const variantMap = variantOptions.get(item.variant_id)
    if (!variantMap) {
      continue
    }

    const requiredByOption = new Map<string, Set<string>>()
    for (const link of optionLinks) {
      const set = requiredByOption.get(link.option_id) ?? new Set<string>()
      set.add(link.option_value_id)
      requiredByOption.set(link.option_id, set)
    }

    let allOptionsMatch = true
    for (const [optionId, selectedValues] of requiredByOption.entries()) {
      const variantValues = variantMap.get(optionId)
      if (!variantValues) {
        allOptionsMatch = false
        break
      }
      let optionMatches = false
      for (const valueId of selectedValues) {
        if (variantValues.has(valueId)) {
          optionMatches = true
          break
        }
      }
      if (!optionMatches) {
        allOptionsMatch = false
        break
      }
    }

    if (allOptionsMatch) {
      return true
    }
  }

  return false
}

export const getOrderDownloadContext = async (
  req: MedusaRequest,
  order: OrderForAccess
) => {
  const qrisService = req.scope.resolve<QrisModuleService>(QRIS_MODULE)
  const payment = await qrisService.getPaymentByOrder(order.id)

  if (!payment || !["CONFIRMED", "COMPLETED"].includes(payment.status)) {
    return {
      files: [] as Array<{ file: CloudFileRecord; blocked: boolean }>,
      productIds: [] as string[],
    }
  }

  const orderItems = await getOrderItemsForAccess(req, order.id)
  const productIds = Array.from(
    new Set(orderItems.map((item) => item.product_id))
  )
  if (!productIds.length) {
    return { files: [], productIds }
  }

  const variantOptions = await getVariantOptionValueMap(
    req,
    orderItems
      .map((item) => item.variant_id)
      .filter((id): id is string => Boolean(id))
  )

  const cloudService = req.scope.resolve<CloudModuleService>(CLOUD_MODULE)
  const files = await cloudService.listActiveFilesWithLinks()
  const matching = files
    .filter((entry) => entry.file.is_active)
    .filter((entry) =>
      fileMatchesOrderItems(
        entry.productIds,
        entry.optionEligible,
        orderItems,
        variantOptions
      )
    )

  return {
    productIds,
    files: matching.map((entry) => ({
      file: entry.file,
      blocked: Boolean(
        order.customer_id &&
          entry.blockedUserIds.includes(order.customer_id)
      ),
    })),
  }
}

export const assertCloudFileAccess = async (
  req: MedusaRequest,
  order: OrderForAccess,
  fileId: string
) => {
  const qrisService = req.scope.resolve<QrisModuleService>(QRIS_MODULE)
  const payment = await qrisService.getPaymentByOrder(order.id)

  if (!payment || !["CONFIRMED", "COMPLETED"].includes(payment.status)) {
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      "File hanya tersedia setelah pembayaran dikonfirmasi admin."
    )
  }

  const cloudService = req.scope.resolve<CloudModuleService>(CLOUD_MODULE)
  const file = await cloudService.getFileRecord(fileId)

  if (!file || file.archived_at || !file.is_active) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      "File tidak ditemukan."
    )
  }

  const orderItems = await getOrderItemsForAccess(req, order.id)
  const links = await cloudService.getFileLinkIds(fileId)
  const variantOptions = await getVariantOptionValueMap(
    req,
    orderItems
      .map((item) => item.variant_id)
      .filter((id): id is string => Boolean(id))
  )

  const eligible = fileMatchesOrderItems(
    links.productIds,
    links.optionEligible,
    orderItems,
    variantOptions
  )

  if (!eligible) {
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      "File ini tidak termasuk produk atau opsi pada order Anda."
    )
  }

  if (order.customer_id && links.blockedUserIds.includes(order.customer_id)) {
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      "Sorry you are blocked, contact admin for help"
    )
  }

  return file
}
