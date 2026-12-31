import {
  formatFeedbackDate,
  helpReportStatusLabel,
  type StoreHelpReport,
} from "@lib/util/feedback"

type OrderHelpReportsProps = {
  reports: StoreHelpReport[]
}

const statusClass = (status: StoreHelpReport["status"]) => {
  if (status === "pending") return "border-sware-border text-sware-muted"
  if (status === "confirmed") {
    return "border-sware-brand text-sware-brand"
  }
  return "border-sware-fg bg-sware-fg text-sware-bg"
}

const OrderHelpReports = ({ reports }: OrderHelpReportsProps) => {
  if (!reports.length) {
    return null
  }

  return (
    <section
      className="border border-sware-border bg-sware-raised"
      data-testid="order-help-reports"
    >
      <div className="border-b border-sware-border p-5">
        <span className="eyebrow">Need Help</span>
        <h2 className="mt-1 text-xl font-semibold tracking-tight text-sware-fg">
          Laporan Anda
        </h2>
      </div>
      <ul className="divide-y divide-sware-border">
        {reports.map((report) => (
          <li key={report.id} className="p-4" data-testid={`order-help-report-${report.id}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <p className="min-w-0 flex-1 whitespace-pre-wrap text-small-regular leading-relaxed text-sware-fg">
                {report.message}
              </p>
              <span
                className={`inline-flex shrink-0 border px-2 py-1 font-mono text-[9px] uppercase tracking-[0.14em] ${statusClass(report.status)}`}
                data-testid="order-help-report-status"
              >
                {helpReportStatusLabel(report.status)}
              </span>
            </div>
            <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.14em] text-sware-subtle">
              {formatFeedbackDate(report.created_at)}
            </p>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default OrderHelpReports
