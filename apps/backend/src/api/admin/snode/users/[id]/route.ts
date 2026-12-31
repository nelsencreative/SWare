import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { updateSNodeUser } from "../../../../../modules/snode/utils/snode-api"
import { parseSNodeText, readSNodeBody } from "../../utils"

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const LANGUAGE_PATTERN = /^[a-z]{2}(?:_[A-Z]{2})?$/

const assertTimezone = (timezone: string) => {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: timezone })
  } catch {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Timezone tidak valid. Gunakan format IANA seperti Asia/Jakarta atau UTC."
    )
  }
}

export const PATCH = async (req: MedusaRequest, res: MedusaResponse) => {
  const params = (req.params ?? {}) as Record<string, string>
  const id = Number(params.id)
  if (!Number.isInteger(id) || id <= 0) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "ID user SNode tidak valid."
    )
  }

  const body = readSNodeBody(req)

  const email = parseSNodeText(body.email).toLowerCase()
  if (!email || email.length > 255 || !EMAIL_PATTERN.test(email)) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Email tidak valid."
    )
  }

  const username = parseSNodeText(body.username)
  if (!username || username.length > 255) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Username wajib diisi (maksimal 255 karakter)."
    )
  }

  const password = typeof body.password === "string" ? body.password : ""
  if (password && password.length < 8) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Password minimal 8 karakter."
    )
  }
  if (password.length > 255) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Password maksimal 255 karakter."
    )
  }

  const timezone = parseSNodeText(body.timezone)
  if (timezone) assertTimezone(timezone)

  const language = parseSNodeText(body.language) || "en"
  if (!LANGUAGE_PATTERN.test(language)) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Language tidak valid. Gunakan kode locale seperti id, en, atau pt_BR."
    )
  }

  const user = await updateSNodeUser(id, {
    email,
    username,
    password: password || undefined,
    timezone: timezone || undefined,
    language,
  })

  res.json({ user })
}
