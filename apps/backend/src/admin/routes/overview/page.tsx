"use client"

import { ChartBar } from "@medusajs/icons"
import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Badge, Button, Heading, Text, toast } from "@medusajs/ui"
import { useCallback, useEffect, useMemo, useState } from "react"
import {
  formatAgentDate,
  formatCompactCurrency,
  formatCurrencyValue,
  getOverviewAnalytics,
  type OverviewAnalytics,
} from "../../lib/agent-api"
import AgentChat from "../../components/agent/agent-chat"
import RevenueLineChart from "../../components/agent/revenue-line-chart"
import SmartMonitoring from "../../components/agent/smart-monitoring"

type RevenuePeriod = "weekly" | "monthly" | "yearly"

const PERIOD_LABELS: Array<{ key: RevenuePeriod; label: string }> = [
  { key: "weekly", label: "Mingguan" },
  { key: "monthly", label: "Bulanan" },
  { key: "yearly", label: "Tahunan" },
]

const MetricCard = ({
  label,
  value,
  hint,
  tone = "default",
}: {
  label: string
  value: string
  hint?: string
  tone?: "default" | "critical" | "warning"
}) => (
  <div
    className={`flex flex-col gap-y-1 rounded-lg border p-4 shadow-elevation-card-rest ${
      tone === "critical"
        ? "border-red-500/40 bg-red-500/5"
        : tone === "warning"
          ? "border-amber-500/40 bg-amber-500/5"
          : "border-ui-border-base bg-ui-bg-base"
    }`}
  >
    <Text size="small" className="text-ui-fg-subtle">
      {label}
    </Text>
    <Text size="xlarge" weight="plus" leading="compact" className="text-ui-fg-base">
      {value}
    </Text>
    {hint && (
      <Text size="small" className="text-ui-fg-subtle">
        {hint}
      </Text>
    )}
  </div>
)

const EmptyRow = ({ colSpan, text }: { colSpan: number; text: string }) => (
  <tr>
    <td colSpan={colSpan} className="px-3 py-4 text-center">
      <Text size="small" className="text-ui-fg-subtle">
        {text}
      </Text>
    </td>
  </tr>
)

const OverviewPage = () => {
  const [analytics, setAnalytics] = useState<OverviewAnalytics | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [period, setPeriod] = useState<RevenuePeriod>("weekly")

  const load = useCallback(async (background = false) => {
    if (background) setRefreshing(true)
    else setLoading(true)
    try {
      const data = await getOverviewAnalytics()
      setAnalytics(data)
      setError(null)
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal memuat Overview."
      setError(message)
      if (!background) toast.error(message)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const series = analytics ? analytics.revenue[period] : null
  const currency = analytics?.currency_code ?? "idr"

  const statusSummary = useMemo(() => {
    if (!analytics) return []
    const m = analytics.metrics
    return [
      {
        label: "Pendapatan (semua waktu)",
        value: formatCompactCurrency(analytics.revenue.all_time, currency),
        hint: `Mata uang utama ${currency.toUpperCase()}`,
        tone: "default" as const,
      },
      {
        label: "Customer aktif (30 hari)",
        value: String(m.active_users),
        hint: `dari ${m.total_customers} customer terdaftar`,
        tone: "default" as const,
      },
      {
        label: "Produk tersedia",
        value: String(m.products_available),
        hint: `${m.products_out_of_stock} habis Â· ${m.products_low_stock} stok menipis`,
        tone: m.products_out_of_stock > 0 ? ("warning" as const) : ("default" as const),
      },
      {
        label: "Order",
        value: String(m.total_orders),
        hint: `${m.paid_orders} order sudah dibayar`,
        tone: "default" as const,
      },
      {
        label: "QRIS pending",
        value: String(m.pending_qris),
        hint: "menunggu konfirmasi/pembayaran",
        tone: m.pending_qris > 0 ? ("warning" as const) : ("default" as const),
      },
      {
        label: "Laporan Need Help",
        value: String(m.pending_help_reports),
        hint: `pending dari ${m.total_help_reports} laporan`,
        tone: m.pending_help_reports > 0 ? ("warning" as const) : ("default" as const),
      },
      {
        label: "Testimoni belum dibalas",
        value: String(m.pending_testimonials),
        hint: `dari ${m.total_testimonials} testimoni`,
        tone: m.pending_testimonials > 0 ? ("warning" as const) : ("default" as const),
      },
      {
        label: "Stok bermasalah",
        value: String(m.products_out_of_stock + m.products_low_stock),
        hint: `${m.products_out_of_stock} habis Â· ${m.products_low_stock} menipis`,
        tone:
          m.products_out_of_stock > 0
            ? ("critical" as const)
            : m.products_low_stock > 0
              ? ("warning" as const)
              : ("default" as const),
      },
    ]
  }, [analytics, currency])

  return (
    <div className="flex flex-col gap-y-4" data-testid="overview-page">
      <div className="flex flex-col gap-3 rounded-lg border border-ui-border-base bg-ui-bg-base px-6 py-5 shadow-elevation-card-rest md:flex-row md:items-center md:justify-between">
        <div>
          <Heading level="h1">Overview</Heading>
          <Text size="small" className="text-ui-fg-subtle">
            Ringkasan toko real-time dari database SWare, AI Agent, dan Smart
            Monitoring.
          </Text>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {analytics && (
            <Text size="small" className="text-ui-fg-subtle">
              Diperbarui {formatAgentDate(analytics.generated_at)}
            </Text>
          )}
          <Button
            type="button"
            size="small"
            variant="secondary"
            isLoading={refreshing || loading}
            onClick={() => load(true)}
            data-testid="overview-refresh"
          >
            Refresh
          </Button>
        </div>
      </div>

      {loading && !analytics ? (
        <div className="rounded-lg border border-ui-border-base bg-ui-bg-base p-6">
          <Text size="small" className="text-ui-fg-subtle">
            Memuat data Overview...
          </Text>
        </div>
      ) : error && !analytics ? (
        <div className="flex flex-col gap-3 rounded-lg border border-ui-border-base bg-ui-bg-base p-6">
          <Text size="small" className="text-ui-fg-error">
            {error}
          </Text>
          <div>
            <Button size="small" onClick={() => load()}>
              Coba lagi
            </Button>
          </div>
        </div>
      ) : analytics ? (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          <div className="flex flex-col gap-4 xl:col-span-8">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-4">
              {statusSummary.map((item) => (
                <MetricCard
                  key={item.label}
                  label={item.label}
                  value={item.value}
                  hint={item.hint}
                  tone={item.tone}
                />
              ))}
            </div>

            <div className="flex flex-col gap-4 rounded-lg border border-ui-border-base bg-ui-bg-base p-5 shadow-elevation-card-rest">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <Text size="small" weight="plus" className="block">
                    Pendapatan
                  </Text>
                  <Text size="small" className="text-ui-fg-subtle">
                    Pendapatan dari pembayaran QRIS berstatus Confirmed atau
                    Completed ({currency.toUpperCase()}).{" "}
                    {series?.label}.
                  </Text>
                  <div className="mt-2 flex items-baseline gap-2">
                    <Heading level="h2">
                      {formatCurrencyValue(series?.total ?? 0, currency)}
                    </Heading>
                    <Text size="small" className="text-ui-fg-subtle">
                      total periode ini
                    </Text>
                  </div>
                </div>
                <div className="flex items-center gap-1 rounded-md border border-ui-border-base p-1">
                  {PERIOD_LABELS.map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setPeriod(item.key)}
                      className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                        period === item.key
                          ? "bg-ui-bg-interactive text-ui-fg-on-color dark:bg-ui-bg-base-pressed dark:text-ui-fg-base"
                          : "text-ui-fg-subtle hover:bg-ui-bg-subtle hover:text-ui-fg-base"
                      }`}
                      data-testid={`revenue-tab-${item.key}`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
              <RevenueLineChart
                points={series?.points ?? []}
                currencyCode={currency}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="flex flex-col rounded-lg border border-ui-border-base bg-ui-bg-base shadow-elevation-card-rest">
                <div className="border-b border-ui-border-base px-4 py-3">
                  <Text size="small" weight="plus" className="block">
                    Top 3 Produk Terlaris
                  </Text>
                  <Text size="small" className="text-ui-fg-subtle">
                    Berdasarkan jumlah quantity pada order dibayar/non-canceled.
                  </Text>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-ui-border-base text-left text-ui-fg-subtle">
                        <th className="px-4 py-2 font-medium">#</th>
                        <th className="px-4 py-2 font-medium">Produk</th>
                        <th className="px-4 py-2 text-right font-medium">Terjual</th>
                        <th className="px-4 py-2 text-right font-medium">Pendapatan</th>
                      </tr>
                    </thead>
                    <tbody>
                      {analytics.top_products.length === 0 ? (
                        <EmptyRow colSpan={4} text="Belum ada data penjualan produk." />
                      ) : (
                        analytics.top_products.map((item, index) => (
                          <tr
                            key={item.product_id}
                            className="border-b border-ui-border-base last:border-b-0"
                          >
                            <td className="px-4 py-2.5 text-ui-fg-subtle">{index + 1}</td>
                            <td className="px-4 py-2.5">
                              <Text size="small" className="font-medium">
                                {item.title}
                              </Text>
                            </td>
                            <td className="px-4 py-2.5 text-right">
                              <Text size="small">{item.quantity}</Text>
                            </td>
                            <td className="px-4 py-2.5 text-right">
                              <Text size="small">
                                {formatCompactCurrency(item.revenue, currency)}
                              </Text>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="flex flex-col rounded-lg border border-ui-border-base bg-ui-bg-base shadow-elevation-card-rest">
                <div className="border-b border-ui-border-base px-4 py-3">
                  <Text size="small" weight="plus" className="block">
                    Stok Menipis / Habis
                  </Text>
                  <Text size="small" className="text-ui-fg-subtle">
                    Varian dengan stok di bawah ambang batas.
                  </Text>
                </div>
                <div className="max-h-[260px] overflow-y-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-ui-border-base text-left text-ui-fg-subtle">
                        <th className="px-4 py-2 font-medium">Produk</th>
                        <th className="px-4 py-2 font-medium">Varian</th>
                        <th className="px-4 py-2 text-right font-medium">Stok</th>
                      </tr>
                    </thead>
                    <tbody>
                      {analytics.low_stock_items.length === 0 ? (
                        <EmptyRow colSpan={3} text="Semua stok aman." />
                      ) : (
                        analytics.low_stock_items.map((item) => (
                          <tr
                            key={`${item.product_id}-${item.variant_id}`}
                            className="border-b border-ui-border-base last:border-b-0"
                          >
                            <td className="px-4 py-2.5">
                              <Text size="small" className="font-medium">
                                {item.product_title}
                              </Text>
                            </td>
                            <td className="px-4 py-2.5">
                              <Text size="small" className="text-ui-fg-subtle">
                                {item.variant_title}
                              </Text>
                            </td>
                            <td className="px-4 py-2.5 text-right">
                              <Badge
                                size="small"
                                color={item.is_out ? "red" : "orange"}
                              >
                                {item.available}
                              </Badge>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="flex flex-col rounded-lg border border-ui-border-base bg-ui-bg-base shadow-elevation-card-rest">
              <div className="border-b border-ui-border-base px-4 py-3">
                <Text size="small" weight="plus" className="block">
                  Order Terbaru
                </Text>
                <Text size="small" className="text-ui-fg-subtle">
                  8 order terakhir dari database.
                </Text>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[620px] text-sm">
                  <thead>
                    <tr className="border-b border-ui-border-base text-left text-ui-fg-subtle">
                      <th className="px-4 py-2 font-medium">Order</th>
                      <th className="px-4 py-2 font-medium">Customer</th>
                      <th className="px-4 py-2 font-medium">Status</th>
                      <th className="px-4 py-2 text-right font-medium">Total</th>
                      <th className="px-4 py-2 text-right font-medium">Tanggal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analytics.recent_orders.length === 0 ? (
                      <EmptyRow colSpan={5} text="Belum ada order." />
                    ) : (
                      analytics.recent_orders.map((order) => (
                        <tr
                          key={order.id}
                          className="border-b border-ui-border-base last:border-b-0"
                        >
                          <td className="px-4 py-2.5">
                            <Text size="small" className="font-medium">
                              #{order.display_id}
                            </Text>
                          </td>
                          <td className="px-4 py-2.5">
                            <Text size="small">{order.customer_name}</Text>
                          </td>
                          <td className="px-4 py-2.5">
                            <Badge
                              size="small"
                              color={
                                order.status === "canceled"
                                  ? "red"
                                  : order.status === "completed"
                                    ? "green"
                                    : "orange"
                              }
                            >
                              {order.status}
                            </Badge>
                          </td>
                          <td className="px-4 py-2.5 text-right">
                            <Text size="small">
                              {formatCurrencyValue(order.total, order.currency_code)}
                            </Text>
                          </td>
                          <td className="px-4 py-2.5 text-right">
                            <Text size="small" className="text-ui-fg-subtle">
                              {formatAgentDate(order.created_at)}
                            </Text>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="flex flex-col rounded-lg border border-ui-border-base bg-ui-bg-base shadow-elevation-card-rest">
                <div className="border-b border-ui-border-base px-4 py-3">
                  <Text size="small" weight="plus" className="block">
                    Laporan Need Help Terbaru
                  </Text>
                </div>
                <div className="flex flex-col divide-y divide-ui-border-base">
                  {analytics.recent_help_reports.length === 0 ? (
                    <div className="px-4 py-5">
                      <Text size="small" className="text-ui-fg-subtle">
                        Belum ada laporan.
                      </Text>
                    </div>
                  ) : (
                    analytics.recent_help_reports.map((report) => (
                      <div key={report.id} className="flex flex-col gap-1 px-4 py-3">
                        <div className="flex items-center justify-between gap-2">
                          <Text size="small" className="font-medium">
                            {report.customer_name}
                          </Text>
                          <Badge
                            size="small"
                            color={
                              report.status === "pending"
                                ? "orange"
                                : report.status === "confirmed"
                                  ? "blue"
                                  : "green"
                            }
                          >
                            {report.status}
                          </Badge>
                        </div>
                        <Text size="small" className="line-clamp-2 text-ui-fg-subtle">
                          {report.message}
                        </Text>
                        <Text size="small" className="text-[10px] text-ui-fg-subtle">
                          {formatAgentDate(report.created_at)}
                        </Text>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="flex flex-col rounded-lg border border-ui-border-base bg-ui-bg-base shadow-elevation-card-rest">
                <div className="border-b border-ui-border-base px-4 py-3">
                  <Text size="small" weight="plus" className="block">
                    Testimoni Terbaru
                  </Text>
                </div>
                <div className="flex flex-col divide-y divide-ui-border-base">
                  {analytics.recent_testimonials.length === 0 ? (
                    <div className="px-4 py-5">
                      <Text size="small" className="text-ui-fg-subtle">
                        Belum ada testimoni.
                      </Text>
                    </div>
                  ) : (
                    analytics.recent_testimonials.map((testimonial) => (
                      <div
                        key={testimonial.id}
                        className="flex flex-col gap-1 px-4 py-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <Text size="small" className="font-medium">
                            {testimonial.customer_name}
                          </Text>
                          <Badge
                            size="small"
                            color={testimonial.rating <= 2 ? "red" : "grey"}
                          >
                            {testimonial.rating}/5
                          </Badge>
                        </div>
                        <Text size="small" className="line-clamp-2 text-ui-fg-subtle">
                          {testimonial.message}
                        </Text>
                        <Text
                          size="small"
                          className={`text-[10px] ${
                            testimonial.has_reply
                              ? "text-ui-fg-subtle"
                              : "text-ui-fg-interactive"
                          }`}
                        >
                          {testimonial.has_reply
                            ? "Sudah dibalas"
                            : "Belum dibalas"}{" "}
                          Â· {formatAgentDate(testimonial.created_at)}
                        </Text>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="order-first flex flex-col gap-4 xl:order-none xl:col-span-4 xl:items-stretch">
            <div className="w-full">
              <div className="aspect-[4/5] w-full">
                <AgentChat />
              </div>
            </div>
            <div className="flex min-h-0 xl:flex-1">
              <SmartMonitoring />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

export const config = defineRouteConfig({
  label: "Overview",
  icon: ChartBar,
})

export default OverviewPage

