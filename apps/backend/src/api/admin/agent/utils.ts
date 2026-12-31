import type { MedusaRequest } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import AgentModuleService, { AGENT_MODULE } from "../../../modules/agent/service"

export const getAgentService = (req: MedusaRequest): AgentModuleService =>
  req.scope.resolve<AgentModuleService>(AGENT_MODULE)

export const readJsonBody = (req: MedusaRequest): Record<string, unknown> => {
  const raw = (req as unknown as { body?: unknown }).body
  if (typeof raw === "string" && raw.trim()) {
    try {
      const parsed = JSON.parse(raw)
      if (parsed && typeof parsed === "object") {
        return parsed as Record<string, unknown>
      }
    } catch {
      return {} as Record<string, unknown>
    }
  }
  return (raw ?? {}) as Record<string, unknown>
}

export const parseBoolean = (value: unknown, fallback: boolean): boolean => {
  if (value === undefined || value === null || value === "") return fallback
  if (typeof value === "boolean") return value
  return ["true", "1", "on", "yes"].includes(String(value).toLowerCase())
}

export const parseOptionalText = (value: unknown): string | null => {
  if (value === undefined || value === null) return null
  const text = String(value).trim()
  return text ? text : null
}

export const normalizeSkillName = (value: unknown): string => {
  const raw = String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/^\/+/, "")
    .replace(/\.md$/i, "")
    .replace(/\s+/g, "-")
  if (!/^[a-z0-9][a-z0-9_-]{1,39}$/.test(raw)) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Nama skill harus 2-40 karakter, huruf kecil, angka, minus, atau underscore."
    )
  }
  return raw
}

export const parseSkillContent = (value: unknown): string => {
  const content = String(value ?? "").trim()
  if (!content) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Isi markdown skill wajib diisi."
    )
  }
  if (content.length > 50000) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Isi markdown skill maksimal 50000 karakter."
    )
  }
  return content
}

export const parseSkillTitle = (value: unknown): string => {
  const title = String(value ?? "").trim()
  if (title.length < 2 || title.length > 80) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Judul skill harus 2-80 karakter."
    )
  }
  return title
}

export const parseSkillDescription = (value: unknown): string | null => {
  const description = String(value ?? "").trim()
  if (description.length > 300) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Deskripsi skill maksimal 300 karakter."
    )
  }
  return description || null
}

export const parseHttpUrl = (
  value: unknown,
  label: string
): string | null => {
  const text = String(value ?? "").trim()
  if (!text) return null
  try {
    const url = new URL(text)
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "protocol")
    }
    return text.replace(/\/+$/, "")
  } catch {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      `${label} harus berupa URL http/https yang valid.`
    )
  }
}
