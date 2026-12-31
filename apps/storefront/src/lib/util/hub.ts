import type { StoreHubProject } from "@lib/data/hub"

export const hubStatusLabel = (status: string): string => {
  const normalized = status.trim().toLowerCase()
  if (normalized === "live") return "Live"
  if (normalized === "beta") return "Beta"
  if (normalized.includes("development")) return "Dalam Pengembangan"
  if (normalized.includes("coming") || normalized.includes("soon")) {
    return "Segera Hadir"
  }
  if (normalized.includes("maintenance")) return "Maintenance"
  if (normalized.includes("archived")) return "Arsip"
  return status
}

export const hubStatusTone = (
  status: string
): "live" | "progress" | "neutral" => {
  const normalized = status.trim().toLowerCase()
  if (normalized === "live") return "live"
  if (normalized === "beta") return "progress"
  if (
    normalized.includes("development") ||
    normalized.includes("coming") ||
    normalized.includes("soon")
  ) {
    return "progress"
  }
  return "neutral"
}

export const formatHubRelease = (project: StoreHubProject): string | null => {
  if (project.release_label) return project.release_label
  if (!project.release_date) return null
  const date = new Date(project.release_date)
  if (Number.isNaN(date.getTime())) return null
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(date)
}

export const hubInitials = (name: string): string =>
  name.replace(/[^a-zA-Z0-9]/g, "").slice(0, 2).toUpperCase() || "SW"

export const hubGoLabel = (project: StoreHubProject): string =>
  `Go to ${project.link_name || project.name}`
