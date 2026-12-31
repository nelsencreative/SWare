import QRCode from "qrcode"
import { MedusaError } from "@medusajs/framework/utils"

type TlvEntry = {
  tag: string
  length: number
  value: string
}

const parseTopLevelTlv = (payload: string): TlvEntry[] | null => {
  const entries: TlvEntry[] = []
  let index = 0

  while (index < payload.length) {
    if (index + 4 > payload.length) {
      return null
    }

    const tag = payload.slice(index, index + 2)
    const rawLength = payload.slice(index + 2, index + 4)

    if (!/^\d{2}$/.test(tag) || !/^\d{2}$/.test(rawLength)) {
      return null
    }

    const length = Number(rawLength)
    const valueStart = index + 4
    const valueEnd = valueStart + length

    if (valueEnd > payload.length) {
      return null
    }

    entries.push({
      tag,
      length,
      value: payload.slice(valueStart, valueEnd),
    })

    index = valueEnd
  }

  return entries
}

export const computeQrisCrc = (value: string): string => {
  let crc = 0xffff

  for (let i = 0; i < value.length; i++) {
    crc ^= value.charCodeAt(i) << 8

    for (let bit = 0; bit < 8; bit++) {
      if (crc & 0x8000) {
        crc = (crc << 1) ^ 0x1021
      } else {
        crc <<= 1
      }

      crc &= 0xffff
    }
  }

  return crc.toString(16).toUpperCase().padStart(4, "0")
}

export type QrisPayloadValidation =
  | { ok: true }
  | { ok: false; error: string }

export const validateQrisPayload = (
  payload: string
): QrisPayloadValidation => {
  if (typeof payload !== "string" || payload.length === 0) {
    return { ok: false, error: "QRIS payload is required." }
  }

  if (payload.length > 4000) {
    return { ok: false, error: "QRIS payload is too long." }
  }

  if (payload !== payload.trim() || /[\r\n\t]/.test(payload)) {
    return {
      ok: false,
      error: "QRIS payload must not contain surrounding, tab, or newline whitespace.",
    }
  }

  const entries = parseTopLevelTlv(payload)

  if (!entries) {
    return {
      ok: false,
      error: "QRIS payload is not a valid EMVCo TLV string.",
    }
  }

  const tags = new Map<string, string>()

  for (const entry of entries) {
    tags.set(entry.tag, entry.value)
  }

  if (tags.get("00") !== "01") {
    return {
      ok: false,
      error: "QRIS payload must start with payload format indicator 01.",
    }
  }

  if (!tags.get("01")) {
    return {
      ok: false,
      error: "QRIS payload is missing the point of initiation method.",
    }
  }

  if (tags.get("58") !== "ID") {
    return {
      ok: false,
      error: "QRIS payload must use country code ID.",
    }
  }

  if (!tags.get("59") || !tags.get("60")) {
    return {
      ok: false,
      error: "QRIS payload is missing merchant name or city.",
    }
  }

  const crcEntry = entries[entries.length - 1]

  if (
    !crcEntry ||
    crcEntry.tag !== "63" ||
    crcEntry.length !== 4 ||
    !/^[0-9A-Fa-f]{4}$/.test(crcEntry.value)
  ) {
    return {
      ok: false,
      error: "QRIS payload must end with a valid tag 63 CRC.",
    }
  }

  const expectedCrc = computeQrisCrc(payload.slice(0, -4))

  if (crcEntry.value.toUpperCase() !== expectedCrc) {
    return {
      ok: false,
      error: "QRIS payload CRC does not match the payload.",
    }
  }

  try {
    const matrix = QRCode.create(payload, { errorCorrectionLevel: "M" })

    if (!matrix.modules?.size) {
      return {
        ok: false,
        error: "QRIS payload cannot be encoded as a QR code.",
      }
    }
  } catch (error) {
    return {
      ok: false,
      error: `QRIS payload cannot be encoded as a QR code: ${
        error instanceof Error ? error.message : "unknown error"
      }`,
    }
  }

  return { ok: true }
}

export const assertValidQrisPayload = (payload: string): void => {
  const validation = validateQrisPayload(payload)

  if (!validation.ok) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, validation.error)
  }
}
