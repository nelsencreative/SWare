export type RawPayment = {
  order_id?: string | null
  status?: string | null
  amount_snapshot?: number | string | null
  currency_code?: string | null
  created_at?: string | Date | null
  confirmed_at?: string | Date | null
  completed_at?: string | Date | null
}

export type RawOrderItem = {
  product_id?: string | null
  variant_id?: string | null
  title?: string | null
  quantity?: number | string | null
  total?: number | string | null
}

export type RawOrder = {
  id: string
  display_id?: number | string | null
  total?: number | string | null
  currency_code?: string | null
  status?: string | null
  created_at?: string | Date | null
  customer_id?: string | null
  items?: RawOrderItem[] | null
}

export type RawVariant = {
  id?: string
  title?: string | null
  manage_inventory?: boolean | null
  inventory_items?: Array<{
    inventory?: {
      location_levels?: Array<{ available_quantity?: number | null }>
    } | null
  }> | null
}

export type RawProduct = {
  id: string
  title?: string | null
  handle?: string | null
  status?: string | null
  variants?: RawVariant[] | null
}

export type RawCustomer = {
  id: string
  email?: string | null
  first_name?: string | null
  last_name?: string | null
  created_at?: string | Date | null
}

export type RawTestimonial = {
  id: string
  order_id?: string | null
  customer_name?: string | null
  rating?: number | string | null
  message?: string | null
  admin_reply?: string | null
  created_at?: string | Date | null
}

export type RawHelpReport = {
  id: string
  order_id?: string | null
  customer_name?: string | null
  message?: string | null
  status?: string | null
  source?: string | null
  created_at?: string | Date | null
}

export type AnalyticsInput = {
  payments: RawPayment[]
  orders: RawOrder[]
  products: RawProduct[]
  customers: RawCustomer[]
  testimonials: RawTestimonial[]
  helpReports: RawHelpReport[]
  lowStockThreshold: number
  now?: Date
}

export type RevenuePoint = {
  label: string
  date: string
  revenue: number
}

export type RevenueSeries = {
  label: string
  total: number
  points: RevenuePoint[]
}

export type LowStockItem = {
  product_id: string
  product_title: string
  variant_id: string
  variant_title: string
  available: number
  is_out: boolean
}

export type TopProduct = {
  product_id: string
  title: string
  quantity: number
  revenue: number
}

export type OverviewAnalytics = {
  generated_at: string
  currency_code: string
  revenue: {
    weekly: RevenueSeries
    monthly: RevenueSeries
    yearly: RevenueSeries
    all_time: number
  }
  metrics: {
    active_users: number
    total_customers: number
    total_orders: number
    paid_orders: number
    products_total: number
    products_available: number
    products_out_of_stock: number
    products_low_stock: number
    pending_qris: number
    pending_help_reports: number
    total_help_reports: number
    pending_testimonials: number
    total_testimonials: number
  }
  top_products: TopProduct[]
  recent_orders: Array<{
    id: string
    display_id: string
    total: number
    currency_code: string
    status: string
    customer_name: string
    created_at: string
  }>
  recent_help_reports: Array<{
    id: string
    customer_name: string
    message: string
    status: string
    created_at: string
  }>
  recent_testimonials: Array<{
    id: string
    customer_name: string
    rating: number
    message: string
    has_reply: boolean
    created_at: string
  }>
  low_stock_items: LowStockItem[]
}

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000

const pad = (value: number) => String(value).padStart(2, "0")

const toDate = (value?: string | Date | null): Date | null => {
  if (!value) return null
  const date = value instanceof Date ? value : new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

const wibParts = (date: Date) => {
  const shifted = new Date(date.getTime() + WIB_OFFSET_MS)
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth(),
    day: shifted.getUTCDate(),
  }
}

const dayKey = (date: Date) => {
  const parts = wibParts(date)
  return `${parts.year}-${pad(parts.month + 1)}-${pad(parts.day)}`
}

const wibMidnightUtc = (year: number, month: number, day: number) =>
  new Date(Date.UTC(year, month, day) - WIB_OFFSET_MS)

const weekdayLabel = (date: Date) =>
  new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    weekday: "short",
  }).format(date)

const numberValue = (value: unknown): number => {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

const roundMoney = (value: number) => Math.round(value * 100) / 100

const customerName = (customer?: RawCustomer | null, fallback?: string) => {
  if (!customer) return fallback || "Guest"
  const full = [customer.first_name, customer.last_name]
    .filter(Boolean)
    .join(" ")
    .trim()
  return full || customer.email || fallback || "Guest"
}

const variantAvailable = (variant: RawVariant): number | null => {
  if (variant.manage_inventory === false) {
    return null
  }
  let total = 0
  for (const item of variant.inventory_items ?? []) {
    for (const level of item?.inventory?.location_levels ?? []) {
      total += numberValue(level?.available_quantity)
    }
  }
  return Math.max(0, total)
}

const productStock = (product: RawProduct): number | null => {
  const variants = product.variants ?? []
  if (!variants.length) return 0
  let total = 0
  for (const variant of variants) {
    const available = variantAvailable(variant)
    if (available === null) return null
    total += available
  }
  return Math.max(0, total)
}

const isPaidPayment = (payment: RawPayment) =>
  payment.status === "CONFIRMED" || payment.status === "COMPLETED"

const paidDate = (payment: RawPayment): Date | null =>
  toDate(payment.completed_at) ||
  toDate(payment.confirmed_at) ||
  toDate(payment.created_at)

export const buildOverviewAnalytics = (
  input: AnalyticsInput
): OverviewAnalytics => {
  const now = input.now ?? new Date()
  const nowParts = wibParts(now)

  const paid = input.payments.filter(isPaidPayment)
  const paidCurrencyCounts = new Map<string, number>()
  for (const payment of paid) {
    const currency = (payment.currency_code ?? "idr").toLowerCase()
    paidCurrencyCounts.set(currency, (paidCurrencyCounts.get(currency) ?? 0) + 1)
  }

  let currencyCode = "idr"
  if (paidCurrencyCounts.size > 0 && !paidCurrencyCounts.has("idr")) {
    currencyCode =
      Array.from(paidCurrencyCounts.entries()).sort((a, b) => b[1] - a[1])[0][0]
  }

  const paidMain = paid.filter(
    (payment) => (payment.currency_code ?? "idr").toLowerCase() === currencyCode
  )

  const revenueByDay = new Map<string, number>()
  const revenueByYear = new Map<number, number>()
  let allTime = 0

  for (const payment of paidMain) {
    const date = paidDate(payment)
    if (!date) continue
    const amount = numberValue(payment.amount_snapshot)
    allTime += amount
    const key = dayKey(date)
    revenueByDay.set(key, (revenueByDay.get(key) ?? 0) + amount)
    const year = wibParts(date).year
    revenueByYear.set(year, (revenueByYear.get(year) ?? 0) + amount)
  }

  const todayMidnight = wibMidnightUtc(
    nowParts.year,
    nowParts.month,
    nowParts.day
  )

  const weeklyPoints: RevenuePoint[] = []
  for (let i = 6; i >= 0; i--) {
    const date = new Date(todayMidnight.getTime() - i * DAY_MS)
    const key = dayKey(date)
    const parts = wibParts(date)
    weeklyPoints.push({
      label: `${weekdayLabel(date)} ${parts.day}`,
      date: key,
      revenue: roundMoney(revenueByDay.get(key) ?? 0),
    })
  }

  const daysInMonth = new Date(
    Date.UTC(nowParts.year, nowParts.month + 1, 0)
  ).getUTCDate()
  const monthlyPoints: RevenuePoint[] = []
  for (let day = 1; day <= daysInMonth; day++) {
    const key = `${nowParts.year}-${pad(nowParts.month + 1)}-${pad(day)}`
    monthlyPoints.push({
      label: String(day),
      date: key,
      revenue: roundMoney(revenueByDay.get(key) ?? 0),
    })
  }

  const yearlyPoints: RevenuePoint[] = []
  for (let year = 2026; year <= 2029; year++) {
    yearlyPoints.push({
      label: String(year),
      date: String(year),
      revenue: roundMoney(revenueByYear.get(year) ?? 0),
    })
  }

  const totalOf = (points: RevenuePoint[]) =>
    roundMoney(points.reduce((sum, point) => sum + point.revenue, 0))

  const nonCanceledOrders = input.orders.filter(
    (order) => order.status !== "canceled"
  )
  const paidOrderIds = new Set(
    paid
      .map((payment) => payment.order_id)
      .filter((id): id is string => Boolean(id))
  )
  const paidOrders = input.orders.filter(
    (order) => paidOrderIds.has(order.id) && order.status !== "canceled"
  )

  const activeSince = new Date(now.getTime() - 30 * DAY_MS)
  const activeCustomerIds = new Set<string>()
  for (const order of nonCanceledOrders) {
    if (!order.customer_id) continue
    const created = toDate(order.created_at)
    if (created && created.getTime() >= activeSince.getTime()) {
      activeCustomerIds.add(order.customer_id)
    }
  }

  const lowStockThreshold = Math.max(0, numberValue(input.lowStockThreshold))
  const lowStockItems: LowStockItem[] = []
  let productsOutOfStock = 0
  let productsLowStock = 0
  let productsAvailable = 0

  for (const product of input.products) {
    const stock = productStock(product)
    const out = stock !== null && stock <= 0
    const low = stock !== null && stock > 0 && stock <= lowStockThreshold
    if (out) productsOutOfStock += 1
    if (low) productsLowStock += 1
    if (product.status === "published" && !out) productsAvailable += 1

    for (const variant of product.variants ?? []) {
      const available = variantAvailable(variant)
      if (available === null) continue
      if (available <= lowStockThreshold) {
        lowStockItems.push({
          product_id: product.id,
          product_title: product.title || product.handle || product.id,
          variant_id: variant.id || "-",
          variant_title: variant.title || "-",
          available,
          is_out: available <= 0,
        })
      }
    }
  }
  lowStockItems.sort((a, b) => a.available - b.available)

  const productSales = new Map<
    string,
    { product_id: string; title: string; quantity: number; revenue: number }
  >()
  const salesOrders = paidOrders.length ? paidOrders : nonCanceledOrders
  for (const order of salesOrders) {
    const orderCurrency = (order.currency_code ?? "").toLowerCase()
    for (const item of order.items ?? []) {
      const key = item.product_id || item.title || "unknown"
      const entry = productSales.get(key) ?? {
        product_id: item.product_id || key,
        title: item.title || "Unknown product",
        quantity: 0,
        revenue: 0,
      }
      entry.quantity += numberValue(item.quantity)
      if (orderCurrency === currencyCode) {
        entry.revenue += numberValue(item.total)
      }
      productSales.set(key, entry)
    }
  }

  const topProducts = Array.from(productSales.values())
    .sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue)
    .slice(0, 3)
    .map((item) => ({ ...item, revenue: roundMoney(item.revenue) }))

  const customerById = new Map(input.customers.map((item) => [item.id, item]))

  const recentOrders = [...input.orders]
    .sort(
      (a, b) =>
        (toDate(b.created_at)?.getTime() ?? 0) -
        (toDate(a.created_at)?.getTime() ?? 0)
    )
    .slice(0, 8)
    .map((order) => ({
      id: order.id,
      display_id:
        order.display_id !== undefined && order.display_id !== null
          ? String(order.display_id)
          : order.id,
      total: numberValue(order.total),
      currency_code: (order.currency_code || currencyCode).toUpperCase(),
      status: order.status || "-",
      customer_name: customerName(
        order.customer_id ? customerById.get(order.customer_id) : null
      ),
      created_at: toDate(order.created_at)?.toISOString() ?? "",
    }))

  const sortedReports = [...input.helpReports].sort(
    (a, b) =>
      (toDate(b.created_at)?.getTime() ?? 0) -
      (toDate(a.created_at)?.getTime() ?? 0)
  )

  const sortedTestimonials = [...input.testimonials].sort(
    (a, b) =>
      (toDate(b.created_at)?.getTime() ?? 0) -
      (toDate(a.created_at)?.getTime() ?? 0)
  )

  return {
    generated_at: now.toISOString(),
    currency_code: currencyCode,
    revenue: {
      weekly: {
        label: "7 hari terakhir",
        total: totalOf(weeklyPoints),
        points: weeklyPoints,
      },
      monthly: {
        label: "Bulan berjalan",
        total: totalOf(monthlyPoints),
        points: monthlyPoints,
      },
      yearly: {
        label: "2026 - 2029",
        total: totalOf(yearlyPoints),
        points: yearlyPoints,
      },
      all_time: roundMoney(allTime),
    },
    metrics: {
      active_users: activeCustomerIds.size,
      total_customers: input.customers.length,
      total_orders: nonCanceledOrders.length,
      paid_orders: paidOrders.length,
      products_total: input.products.length,
      products_available: productsAvailable,
      products_out_of_stock: productsOutOfStock,
      products_low_stock: productsLowStock,
      pending_qris: input.payments.filter(
        (payment) => payment.status === "PENDING"
      ).length,
      pending_help_reports: input.helpReports.filter(
        (report) => report.status === "pending"
      ).length,
      total_help_reports: input.helpReports.length,
      pending_testimonials: input.testimonials.filter(
        (testimonial) => !testimonial.admin_reply
      ).length,
      total_testimonials: input.testimonials.length,
    },
    top_products: topProducts,
    recent_orders: recentOrders,
    recent_help_reports: sortedReports.slice(0, 5).map((report) => ({
      id: report.id,
      customer_name: report.customer_name || "Guest",
      message: report.message || "",
      status: report.status || "pending",
      created_at: toDate(report.created_at)?.toISOString() ?? "",
    })),
    recent_testimonials: sortedTestimonials.slice(0, 5).map((testimonial) => ({
      id: testimonial.id,
      customer_name: testimonial.customer_name || "Customer",
      rating: numberValue(testimonial.rating),
      message: testimonial.message || "",
      has_reply: Boolean(testimonial.admin_reply),
      created_at: toDate(testimonial.created_at)?.toISOString() ?? "",
    })),
    low_stock_items: lowStockItems.slice(0, 8),
  }
}
