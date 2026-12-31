"use client"

import { Badge, Button, Text } from "@medusajs/ui"
import { useCallback, useEffect, useState } from "react"
import {
  formatAgentDate,
  listMonitoringReports,
  severityLabel,
  type MonitoringReport,
} from "../../lib/agent-api"
import MarkdownViewer from "./markdown-viewer"

const severityClasses = (severity: MonitoringReport["severity"]) => {
  if (severity === "critical") {
    return "border-red-500/40 bg-red-500/5"
  }
  if (severity === "warning") {
    return "border-amber-500/40 bg-amber-500/5"
  }
  return "border-ui-border-base bg-ui-bg-subtle"
}

const severityColor = (severity: MonitoringReport["severity"]) => {
  if (severity === "critical") return "red" as const
  if (severity === "warning") return "orange" as const
  return "blue" as const
}

const PAGE_SIZE = 3

const SmartMonitoring = () => {
  const [reports, setReports] = useState<MonitoringReport[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [page, setPage] = useState(0)

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true)
    try {
      const items = await listMonitoringReports(25)
      setReports((current) =>
        JSON.stringify(current) === JSON.stringify(items) ? current : items
      )
      setError(null)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat Smart Monitoring."
      )
    } finally {
      if (!silent) setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
    const timer = setInterval(() => {
      if (!document.hidden) load(true)
    }, 30000)
    const onUpdated = () => load(true)
    window.addEventListener("sware-monitoring-updated", onUpdated)
    return () => {
      clearInterval(timer)
      window.removeEventListener("sware-monitoring-updated", onUpdated)
    }
  }, [load])

  const totalPages = Math.max(1, Math.ceil(reports.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages - 1)
  const pageReports = reports.slice(
    safePage * PAGE_SIZE,
    safePage * PAGE_SIZE + PAGE_SIZE
  )

  return (
    <div
      className="flex max-h-[420px] min-h-0 flex-col overflow-hidden rounded-lg border border-ui-border-base bg-ui-bg-base xl:h-full xl:max-h-none"
      data-testid="smart-monitoring"
    >
      <div className="flex items-center justify-between gap-3 border-b border-ui-border-base px-4 py-3">
        <div>
          <Text size="small" weight="plus" className="block">
            Smart Monitoring
          </Text>
          <Text size="small" className="text-ui-fg-subtle">
            Laporan otomatis dari Agent (tanpa input). Event listener via n8n.
          </Text>
        </div>
        <Badge size="small" color="green">
          Auto
        </Badge>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-y-2.5 overflow-y-auto p-4">
        {loading ? (
          <Text size="small" className="text-ui-fg-subtle">
            Memuat laporan monitoring...
          </Text>
        ) : error ? (
          <Text size="small" className="text-ui-fg-error">
            {error}
          </Text>
        ) : reports.length === 0 ? (
          <div className="flex flex-col gap-y-1 py-6">
            <Text size="small" weight="plus">
              Belum ada laporan
            </Text>
            <Text size="small" className="text-ui-fg-subtle">
              Agent akan mengirim laporan otomatis saat stok habis/menipis,
              ada testimoni rating rendah, atau laporan Need Help baru. Atur
              webhook n8n di halaman Automation.
            </Text>
          </div>
        ) : (
          pageReports.map((report) => {
            const rawAction = report.payload?.action as
              | { label?: unknown; path?: unknown }
              | undefined
            const actionPath =
              typeof rawAction?.path === "string" &&
              rawAction.path.startsWith("/app")
                ? rawAction.path
                : null
            const actionLabel =
              typeof rawAction?.label === "string" && rawAction.label.trim()
                ? rawAction.label.trim()
                : "Buka halaman"
            return (
              <div
                key={report.id}
                className={`flex flex-col gap-y-1.5 rounded-lg border p-3 ${severityClasses(
                  report.severity
                )}`}
                data-testid={`monitoring-report-${report.severity}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <Text size="small" weight="plus">
                    {report.title}
                  </Text>
                  <Badge size="small" color={severityColor(report.severity)}>
                    {severityLabel(report.severity)}
                  </Badge>
                </div>
                <MarkdownViewer
                  content={report.message}
                  className="text-xs"
                  codeBlockClassName="text-xs"
                />
                {actionPath && (
                  <div>
                    <Button
                      type="button"
                      size="small"
                      variant="secondary"
                      onClick={() => {
                        window.location.assign(actionPath)
                      }}
                      data-testid={`monitoring-action-${report.id}`}
                    >
                      {actionLabel}
                    </Button>
                  </div>
                )}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ui-border-base/60 pt-1.5">
                  <Text
                    size="small"
                    className="font-mono text-[10px] uppercase tracking-wide text-ui-fg-subtle"
                  >
                    {report.event_type}
                  </Text>
                  <Text size="small" className="text-[10px] text-ui-fg-subtle">
                    {formatAgentDate(report.created_at)}
                  </Text>
                </div>
              </div>
            )
          })
        )}
      </div>

      {!loading && !error && reports.length > 0 && (
        <div className="flex items-center justify-between gap-2 border-t border-ui-border-base px-4 py-2.5">
          <Text size="small" className="text-ui-fg-subtle">
            {safePage * PAGE_SIZE + 1}–
            {Math.min(reports.length, (safePage + 1) * PAGE_SIZE)} dari{" "}
            {reports.length}
          </Text>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="small"
              variant="secondary"
              disabled={safePage <= 0}
              onClick={() => setPage(Math.max(0, safePage - 1))}
              data-testid="monitoring-prev"
            >
              Sebelumnya
            </Button>
            <Text size="small" className="text-ui-fg-subtle">
              {safePage + 1}/{totalPages}
            </Text>
            <Button
              type="button"
              size="small"
              variant="secondary"
              disabled={safePage >= totalPages - 1}
              onClick={() => setPage(Math.min(totalPages - 1, safePage + 1))}
              data-testid="monitoring-next"
            >
              Berikutnya
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

export default SmartMonitoring
