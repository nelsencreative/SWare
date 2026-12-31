import { MedusaError } from "@medusajs/framework/utils"

export const parseStringArrayField = (value: unknown): string[] | undefined => {
  if (value === undefined || value === null) {
    return undefined
  }

  if (Array.isArray(value)) {
    return value
      .map((item) => String(item).trim())
      .filter((item) => item.length > 0)
  }

  const raw = String(value).trim()
  if (!raw) {
    return []
  }

  try {
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed)) {
      return parsed
        .map((item) => String(item).trim())
        .filter((item) => item.length > 0)
    }
  } catch {
    return raw
      .split(",")
      .map((item) => item.trim())
      .filter((item) => item.length > 0)
  }

  throw new MedusaError(
    MedusaError.Types.INVALID_DATA,
    "Format daftar pilihan tidak valid."
  )
}

export const parseOptionEligibleField = (
  value: unknown
): Array<{
  product_id: string
  option_id: string
  option_value_id: string
}> | undefined => {
  if (value === undefined || value === null) {
    return undefined
  }

  if (value === "") {
    return []
  }

  let parsed: unknown = value
  if (typeof value === "string") {
    try {
      parsed = JSON.parse(value)
    } catch {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Format pilihan opsi produk tidak valid."
      )
    }
  }

  if (!Array.isArray(parsed)) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Format pilihan opsi produk tidak valid."
    )
  }

  const unique = new Map<
    string,
    { product_id: string; option_id: string; option_value_id: string }
  >()

  for (const item of parsed) {
    if (!item || typeof item !== "object") {
      continue
    }
    const record = item as Record<string, unknown>
    const product_id = String(record.product_id ?? "").trim()
    const option_id = String(record.option_id ?? "").trim()
    const option_value_id = String(record.option_value_id ?? "").trim()
    if (!product_id || !option_id || !option_value_id) {
      continue
    }
    unique.set(`${product_id}:${option_value_id}`, {
      product_id,
      option_id,
      option_value_id,
    })
  }

  return Array.from(unique.values())
}

export const parseBooleanField = (
  value: unknown,
  fallback?: boolean
): boolean => {
  if (value === undefined || value === null || value === "") {
    if (fallback !== undefined) {
      return fallback
    }
    return false
  }
  if (typeof value === "boolean") {
    return value
  }
  return String(value).toLowerCase() === "true" || String(value) === "1"
}
