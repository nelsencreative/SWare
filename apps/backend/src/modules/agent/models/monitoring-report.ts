import { model } from "@medusajs/framework/utils"

const MonitoringReport = model.define(
  { name: "MonitoringReport", tableName: "monitoring_report" },
  {
    id: model.id({ prefix: "monrep" }).primaryKey(),
    event_type: model.text().index(),
    severity: model.enum(["critical", "warning", "info"]).default("info"),
    title: model.text(),
    message: model.text(),
    payload: model.json().nullable(),
    source: model.text().nullable(),
  }
)

export default MonitoringReport
