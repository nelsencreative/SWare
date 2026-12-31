import { FlagMini } from "@medusajs/icons"
import { defineRouteConfig } from "@medusajs/admin-sdk"
import {
  Badge,
  Container,
  Heading,
  Select,
  Table,
  Text,
  toast,
} from "@medusajs/ui"
import { useCallback, useEffect, useState } from "react"
import {
  adminFeedbackFetch,
  formatFeedbackDate,
  formatSourceLabel,
  REPORT_STATUSES,
  type AdminHelpReport,
  type ReportStatus,
} from "../../lib/feedback-api"

const statusColor = (status: ReportStatus) => {
  if (status === "pending") return "orange" as const
  if (status === "confirmed") return "blue" as const
  return "green" as const
}

const statusLabel = (status: ReportStatus) => {
  if (status === "pending") return "Pending"
  if (status === "confirmed") return "Confirmed"
  return "Completed"
}

const ReportsPage = () => {
  const [loading, setLoading] = useState(true)
  const [items, setItems] = useState<AdminHelpReport[]>([])
  const [updatingId, setUpdatingId] = useState<string | null>(null)

  const loadData = useCallback(async () => {
    try {
      const data = await adminFeedbackFetch<{ reports: AdminHelpReport[] }>(
        "/admin/help-reports"
      )
      setItems(data.reports ?? [])
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal memuat laporan."
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  const changeStatus = async (report: AdminHelpReport, next: ReportStatus) => {
    if (next === report.status) return
    setUpdatingId(report.id)
    try {
      await adminFeedbackFetch(`/admin/help-reports/${report.id}/status`, {
        method: "POST",
        body: JSON.stringify({ status: next }),
      })
      toast.success(`Status laporan diubah ke ${statusLabel(next)}.`)
      await loadData()
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal mengubah status laporan."
      )
    } finally {
      setUpdatingId(null)
    }
  }

  return (
    <div className="flex flex-col gap-y-4" data-testid="reports-admin-page">
      <Container className="divide-y p-0">
        <div className="flex flex-col gap-3 px-6 py-5 md:flex-row md:items-center md:justify-between">
          <div>
            <Heading level="h1">Report</Heading>
            <Text size="small" className="text-ui-fg-subtle">
              Daftar laporan dari customer melalui fitur Need Help. Ubah status
              laporan untuk ditampilkan pada detail order customer.
            </Text>
          </div>
          <Badge size="small" color="grey">
            {items.length} laporan
          </Badge>
        </div>

        <div className="border-b border-ui-border-base px-6 py-3 md:hidden">
          <Text size="small" className="text-ui-fg-subtle">
            Geser tabel ke kiri atau kanan untuk melihat semua kolom.
          </Text>
        </div>

        <div className="overflow-x-auto">
          {loading ? (
            <div className="p-6">
              <Text size="small">Memuat laporan...</Text>
            </div>
          ) : items.length === 0 ? (
            <div className="p-6">
              <Text size="small" className="text-ui-fg-subtle">
                Belum ada laporan dari customer.
              </Text>
            </div>
          ) : (
            <Table className="min-w-[900px]" data-testid="reports-table">
              <Table.Header>
                <Table.Row>
                  <Table.HeaderCell className="whitespace-nowrap">Username</Table.HeaderCell>
                  <Table.HeaderCell className="whitespace-nowrap">Laporan</Table.HeaderCell>
                  <Table.HeaderCell className="whitespace-nowrap">Sumber</Table.HeaderCell>
                  <Table.HeaderCell className="whitespace-nowrap">Tanggal</Table.HeaderCell>
                  <Table.HeaderCell className="whitespace-nowrap">Status</Table.HeaderCell>
                  <Table.HeaderCell className="whitespace-nowrap">Ubah Status</Table.HeaderCell>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {items.map((report) => (
                  <Table.Row key={report.id} data-testid={`report-row-${report.id}`}>
                    <Table.Cell className="whitespace-nowrap">
                      <Text size="small" className="font-medium">
                        {report.customer_name}
                      </Text>
                      {report.order_id && (
                        <Text size="small" className="text-ui-fg-subtle">
                          Order: {report.order_id}
                        </Text>
                      )}
                    </Table.Cell>
                    <Table.Cell>
                      <Text size="small" className="max-w-[360px] whitespace-pre-wrap">
                        {report.message}
                      </Text>
                    </Table.Cell>
                    <Table.Cell className="whitespace-nowrap">
                      <Text size="small">{formatSourceLabel(report.source)}</Text>
                    </Table.Cell>
                    <Table.Cell className="whitespace-nowrap">
                      <Text size="small">{formatFeedbackDate(report.created_at)}</Text>
                    </Table.Cell>
                    <Table.Cell className="whitespace-nowrap">
                      <Badge color={statusColor(report.status)} size="small">
                        {statusLabel(report.status)}
                      </Badge>
                    </Table.Cell>
                    <Table.Cell className="whitespace-nowrap">
                      <Select
                        value={report.status}
                        onValueChange={(value) =>
                          changeStatus(report, value as ReportStatus)
                        }
                        disabled={updatingId === report.id}
                        data-testid={`report-status-${report.id}`}
                      >
                        <Select.Trigger className="w-[140px]">
                          {statusLabel(report.status)}
                        </Select.Trigger>
                        <Select.Content>
                          {REPORT_STATUSES.map((status) => (
                            <Select.Item key={status} value={status}>
                              {statusLabel(status)}
                            </Select.Item>
                          ))}
                        </Select.Content>
                      </Select>
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table>
          )}
        </div>
      </Container>
    </div>
  )
}

export const config = defineRouteConfig({
  label: "Report",
  icon: FlagMini,
})

export default ReportsPage
