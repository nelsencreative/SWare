import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import AgentModuleService, { AGENT_MODULE } from "../service"
import { FEEDBACK_MODULE } from "../../feedback/service"
import type FeedbackModuleService from "../../feedback/service"
import { CLOUD_MODULE } from "../../cloud/service"
import type CloudModuleService from "../../cloud/service"
import { HUB_MODULE } from "../../hub/service"
import type HubModuleService from "../../hub/service"
import { QRIS_MODULE } from "../../qris/constants"
import type QrisModuleService from "../../qris/service"
import {
  buildOverviewAnalytics,
  type RawCustomer,
  type RawHelpReport,
  type RawOrder,
  type RawPayment,
  type RawProduct,
  type RawTestimonial,
  type RawVariant,
} from "./overview-analytics"

const numberValue = (value: unknown) => {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

const variantStock = (variant: Record<string, unknown>): number | null => {
  if (variant.manage_inventory === false) return null
  let total = 0
  const items = (variant.inventory_items ?? []) as Array<{
    inventory?: {
      location_levels?: Array<{ available_quantity?: number | null }>
    } | null
  }>
  for (const item of items) {
    for (const level of item?.inventory?.location_levels ?? []) {
      total += numberValue(level?.available_quantity)
    }
  }
  return Math.max(0, total)
}

export type AdminDatabaseContext = {
  json: string
  summary: string
  products: RawProduct[]
  orders: RawOrder[]
  customers: RawCustomer[]
  payments: RawPayment[]
}

export const buildAdminDatabaseContext = async (
  container: MedusaContainer
): Promise<AdminDatabaseContext> => {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const agentService = container.resolve<AgentModuleService>(AGENT_MODULE)
  const feedbackService = container.resolve<FeedbackModuleService>(FEEDBACK_MODULE)
  const qrisService = container.resolve<QrisModuleService>(QRIS_MODULE)
  const cloudService = container.resolve<CloudModuleService>(CLOUD_MODULE)
  const hubService = container.resolve<HubModuleService>(HUB_MODULE)
  const settings = await agentService.getSettings()

  const [productGraph, orderGraph, customerGraph] = await Promise.all([
    query.graph({
      entity: "product",
      fields: [
        "id",
        "title",
        "handle",
        "status",
        "description",
        "categories.id",
        "categories.name",
        "options.id",
        "options.title",
        "options.values.id",
        "options.values.value",
        "variants.id",
        "variants.title",
        "variants.sku",
        "variants.manage_inventory",
        "variants.prices.amount",
        "variants.prices.currency_code",
        "variants.inventory_items.inventory.location_levels.available_quantity",
      ],
      pagination: { take: 200, skip: 0 },
      order: { created_at: "ASC" },
    } as never),
    query.graph({
      entity: "order",
      fields: [
        "id",
        "display_id",
        "total",
        "currency_code",
        "status",
        "created_at",
        "customer_id",
        "items.id",
        "items.title",
        "items.quantity",
        "items.product_id",
        "items.variant_id",
        "items.total",
      ],
      pagination: { take: 120, skip: 0 },
      order: { created_at: "DESC" },
    } as never),
    query.graph({
      entity: "customer",
      fields: [
        "id",
        "email",
        "first_name",
        "last_name",
        "phone",
        "has_account",
        "created_at",
      ],
      pagination: { take: 250, skip: 0 },
      order: { created_at: "DESC" },
    } as never),
  ])

  const productsRaw = (productGraph.data ?? []) as Array<
    Record<string, unknown>
  >
  const orders = (orderGraph.data ?? []) as unknown as RawOrder[]
  const customers = (customerGraph.data ?? []) as unknown as RawCustomer[]

  const products: RawProduct[] = productsRaw.map((product) => ({
    id: String(product.id),
    title: (product.title as string) ?? null,
    handle: (product.handle as string) ?? null,
    status: (product.status as string) ?? null,
    variants: ((product.variants ?? []) as Array<Record<string, unknown>>).map(
      (variant) => ({
        id: String(variant.id ?? ""),
        title: (variant.title as string) ?? null,
        manage_inventory: (variant.manage_inventory as boolean) ?? null,
        inventory_items: (variant.inventory_items ??
          []) as RawVariant["inventory_items"],
      })
    ),
  }))

  const [testimonialsRaw, reports, paymentsRaw, cloudFiles, hubProjects] =
    await Promise.all([
      feedbackService.listTestimonialsNewest(100),
      feedbackService.listReportsNewest(100),
      qrisService.listQrisPayments({}, { take: 150 } as never),
      cloudService.listCloudFiles({}, { take: 100 } as never),
      hubService.listActiveProjects(),
    ])

  const testimonials = testimonialsRaw as RawTestimonial[]
  const helpReports = reports as RawHelpReport[]
  const payments = paymentsRaw as unknown as RawPayment[]

  const analytics = buildOverviewAnalytics({
    payments,
    orders,
    products,
    customers,
    testimonials,
    helpReports,
    lowStockThreshold: settings.low_stock_threshold ?? 5,
  })

  const compactProducts = productsRaw.map((product) => ({
    id: product.id,
    title: product.title,
    handle: product.handle,
    status: product.status,
    description:
      typeof product.description === "string"
        ? product.description.slice(0, 300)
        : product.description ?? null,
    categories: (
      (product.categories ?? []) as Array<{ id?: string; name?: string }>
    ).map((category) => category.name || category.id),
    options: (
      (product.options ?? []) as Array<{
        id?: string
        title?: string
        values?: Array<{ id?: string; value?: string }>
      }>
    ).map((option) => ({
      id: option.id,
      title: option.title,
      values: (option.values ?? []).map((value) => value.value),
    })),
    variants: (
      (product.variants ?? []) as Array<Record<string, unknown>>
    ).map((variant) => ({
      id: variant.id,
      title: variant.title,
      sku: variant.sku,
      stock: variantStock(variant),
      prices: (
        (variant.prices ?? []) as Array<{
          amount?: number
          currency_code?: string
        }>
      ).map((price) => ({
        amount: price.amount,
        currency_code: price.currency_code,
      })),
    })),
  }))

  const payload = {
    instructions:
      "Gunakan data ini sebagai sumber kebenaran. Data dibatasi agar ringkas; sebutkan jika perlu data di luar snapshot.",
    generated_at: new Date().toISOString(),
    store_currency: analytics.currency_code,
    analytics,
    products: compactProducts,
    customers: customers.map((customer) => {
      const fullName = [customer.first_name, customer.last_name]
        .filter(Boolean)
        .join(" ")
        .trim()
      return {
        id: customer.id,
        name: fullName || customer.email || "Guest",
        email: customer.email ?? null,
        created_at: customer.created_at ?? null,
      }
    }),
    orders: orders.map((order) => ({
      id: order.id,
      display_id: order.display_id,
      total: order.total,
      currency_code: order.currency_code,
      status: order.status,
      created_at: order.created_at,
      customer_id: order.customer_id,
      items: (order.items ?? []).map((item) => ({
        title: item.title,
        quantity: item.quantity,
        product_id: item.product_id,
        variant_id: item.variant_id,
        total: item.total,
      })),
    })),
    qris_payments: (payments as unknown as Array<Record<string, unknown>>).map(
      (payment) => ({
        id: payment.id,
        order_id: payment.order_id,
        status: payment.status,
        amount: payment.amount_snapshot,
        currency_code: payment.currency_code,
        created_at: payment.created_at,
        confirmed_at: payment.confirmed_at,
        completed_at: payment.completed_at,
        admin_note: payment.admin_note ?? null,
        customer_note: payment.customer_note ?? null,
      })
    ),
    testimonials: testimonials.map((testimonial) => ({
      id: testimonial.id,
      order_id: testimonial.order_id ?? null,
      customer_name: testimonial.customer_name ?? null,
      rating: testimonial.rating,
      message: testimonial.message,
      admin_reply: testimonial.admin_reply ?? null,
      created_at: testimonial.created_at ?? null,
    })),
    help_reports: helpReports.map((report) => ({
      id: report.id,
      order_id: report.order_id ?? null,
      customer_name: report.customer_name ?? null,
      message: report.message,
      status: report.status,
      source: report.source ?? null,
      created_at: report.created_at ?? null,
    })),
    cloud_files: (
      cloudFiles as unknown as Array<Record<string, unknown>>
    ).map((file) => ({
      id: file.id,
      name: file.name,
      name_file: file.name_file,
      version: file.version,
      format: file.format,
      is_active: file.is_active,
      archived_at: file.archived_at ?? null,
    })),
    hub_projects: hubProjects.map((project) => ({
      id: project.id,
      name: project.name,
      slug: project.slug,
      status: project.status,
      platform: project.platform,
      is_active: project.is_active,
    })),
    skills_catalog: (await agentService.listSkillsOrdered())
      .filter((skill) => skill.is_active)
      .map((skill) => ({
        name: skill.name,
        file: `${skill.name.toUpperCase()}.md`,
        title: skill.title,
        description: skill.description,
      })),
  }

  return {
    json: JSON.stringify(payload),
    summary: `Snapshot database SWare: ${compactProducts.length} produk, ${customers.length} customer, ${orders.length} order terbaru, ${testimonials.length} testimoni, ${helpReports.length} laporan, ${payments.length} pembayaran QRIS, ${cloudFiles.length} file cloud, ${hubProjects.length} projek hub.`,
    products,
    orders,
    customers,
    payments,
  }
}
