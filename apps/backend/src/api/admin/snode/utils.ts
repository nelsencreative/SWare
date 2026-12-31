import type { MedusaRequest } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import SNodeModuleService, { SNODE_MODULE } from "../../../modules/snode/service"
import type { SNodePresetInput } from "../../../modules/snode/utils/serialize"

export const getSNodeService = (req: MedusaRequest) =>
  req.scope.resolve<SNodeModuleService>(SNODE_MODULE)

export const readSNodeBody = (req: MedusaRequest): Record<string, unknown> => {
  const raw = (req as unknown as { body?: unknown }).body
  if (typeof raw === "string" && raw.trim()) {
    try {
      const parsed = JSON.parse(raw)
      if (parsed && typeof parsed === "object") {
        return parsed as Record<string, unknown>
      }
    } catch {
      return {}
    }
  }
  return (raw ?? {}) as Record<string, unknown>
}

export const parseSNodeText = (value: unknown) =>
  typeof value === "string" ? value.trim() : ""

export const parseSNodeOptionalText = (value: unknown) => {
  const text = parseSNodeText(value)
  return text ? text : null
}

export const parseSNodeInt = (
  value: unknown,
  label: string,
  options: { min?: number; max?: number } = {}
) => {
  const parsed = typeof value === "number" ? value : Number(value)
  const min = options.min ?? 0
  const max = options.max ?? Number.MAX_SAFE_INTEGER
  if (!Number.isInteger(parsed) || parsed < min || parsed > max) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      `${label} harus bilangan bulat ${min}-${max}.`
    )
  }
  return parsed
}

export const parseSNodeOptionalInt = (
  value: unknown,
  label: string,
  options: { min?: number; max?: number } = {}
): number | null => {
  if (value === null || value === undefined || value === "") return null
  return parseSNodeInt(value, label, options)
}

const has = (body: Record<string, unknown>, key: string) =>
  Object.prototype.hasOwnProperty.call(body, key)

export const parseSNodePresetBody = (
  body: Record<string, unknown>,
  options: { partial?: boolean } = {}
): Partial<SNodePresetInput> => {
  const partial = Boolean(options.partial)
  const input: Partial<SNodePresetInput> = {}

  if (!partial || has(body, "name")) {
    const name = parseSNodeText(body.name)
    if (!name) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Nama preset wajib diisi."
      )
    }
    if (name.length > 80) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Nama preset maksimal 80 karakter."
      )
    }
    input.name = name
  }

  if (!partial || has(body, "description")) {
    input.description = parseSNodeOptionalText(body.description)
  }

  const numberFields: Array<{
    key: keyof Pick<
      SNodePresetInput,
      | "memory"
      | "cpu"
      | "disk"
      | "swap"
      | "io"
      | "allocation_limit"
      | "backup_limit"
      | "database_limit"
    >
    label: string
    required: boolean
    min: number
    max: number
    fallback: number
  }> = [
    { key: "memory", label: "Memory (MB)", required: true, min: 0, max: 10_000_000, fallback: 1024 },
    { key: "cpu", label: "CPU (%)", required: true, min: 0, max: 100_000, fallback: 100 },
    { key: "disk", label: "Disk (MB)", required: true, min: 0, max: 100_000_000, fallback: 5120 },
    { key: "swap", label: "Swap (MB)", required: false, min: -1, max: 1_000_000, fallback: 0 },
    { key: "io", label: "IO weight", required: false, min: 1, max: 1000, fallback: 500 },
    { key: "allocation_limit", label: "Allocation limit", required: false, min: 0, max: 1000, fallback: 0 },
    { key: "backup_limit", label: "Backup limit", required: false, min: 0, max: 1000, fallback: 0 },
    { key: "database_limit", label: "Database limit", required: false, min: 0, max: 1000, fallback: 0 },
  ]

  for (const field of numberFields) {
    if (!partial && field.required && !has(body, field.key)) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        `${field.label} wajib diisi.`
      )
    }
    if (has(body, field.key)) {
      ;(input as Record<string, unknown>)[field.key] = parseSNodeInt(
        body[field.key],
        field.label,
        { min: field.min, max: field.max }
      )
    } else if (!partial) {
      ;(input as Record<string, unknown>)[field.key] = field.fallback
    }
  }

  if (has(body, "threads")) {
    const threads = parseSNodeOptionalText(body.threads)
    if (threads && !/^[0-9-,]+$/.test(threads)) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "CPU threads hanya boleh berisi angka, koma, dan tanda hubung (contoh: 0-2)."
      )
    }
    input.threads = threads
  } else if (!partial) {
    input.threads = null
  }

  return input
}