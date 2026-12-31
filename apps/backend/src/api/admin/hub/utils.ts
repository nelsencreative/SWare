import type { MedusaRequest } from "@medusajs/framework/http"
import HubModuleService, { HUB_MODULE } from "../../../modules/hub/service"
import { readStorageFile } from "../../../lib/storage"

export const getHubService = (req: MedusaRequest): HubModuleService =>
  req.scope.resolve<HubModuleService>(HUB_MODULE)

export const streamHubMedia = async (
  res: import("@medusajs/framework/http").MedusaResponse,
  storageKey: string | null | undefined,
  mimeType: string | null | undefined
) => {
  if (!storageKey) {
    res.status(404).json({ message: "Aset tidak ditemukan." })
    return
  }
  try {
    const buffer = await readStorageFile(storageKey)
    res.setHeader("Content-Type", mimeType || "application/octet-stream")
    res.setHeader("Cache-Control", "private, max-age=60")
    res.send(buffer)
  } catch {
    res.status(404).json({ message: "Aset tidak ditemukan." })
  }
}

export const parseFeatures = (value: unknown): string[] => {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean)
  }
  if (typeof value === "string") {
    const raw = value.trim()
    if (!raw) return []
    if (raw.startsWith("[")) {
      try {
        return parseFeatures(JSON.parse(raw))
      } catch {
        return []
      }
    }
    return raw
      .split(/\r?\n/)
      .map((line) => line.replace(/^[-*]\s*/, "").trim())
      .filter(Boolean)
  }
  return []
}

export const parseOptionalText = (value: unknown): string | null => {
  if (value === undefined || value === null) return null
  const text = String(value).trim()
  return text ? text : null
}

export const parseOptionalDate = (value: unknown): Date | null => {
  if (value === undefined || value === null) return null
  const text = String(value).trim()
  if (!text) return null
  const date = new Date(text)
  return Number.isNaN(date.getTime()) ? null : date
}

export const parseBooleanValue = (
  value: unknown,
  fallback: boolean
): boolean => {
  if (value === undefined || value === null || value === "") return fallback
  if (typeof value === "boolean") return value
  return ["true", "1", "on", "yes"].includes(String(value).toLowerCase())
}

export const parseNumberValue = (value: unknown, fallback: number): number => {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

export const slugify = (value: string): string =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
