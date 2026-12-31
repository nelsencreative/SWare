import type { HttpTypes } from "@medusajs/types"

export const CART_CONTACT_PHONE_KEY = "customer_phone"
export const CART_CONTACT_WHATSAPP_KEY = "customer_whatsapp"
export const CUSTOMER_WHATSAPP_METADATA_KEY = "whatsapp_number"

export const WHATSAPP_HELPER_TEXT =
  "Pastikan Nomor WhatsApp aktif dan dapat dihubungi"

export const normalizePhoneNumber = (value: string): string => {
  const compact = value.trim().replace(/[\s\-().]/g, "")

  if (!compact) {
    return ""
  }

  if (/^08\d+$/.test(compact)) {
    return `+62${compact.slice(1)}`
  }

  if (/^628\d+$/.test(compact)) {
    return `+${compact}`
  }

  return compact
}

export const validatePhoneNumber = (
  rawValue: string,
  label: string,
  required = true
): string | null => {
  const normalized = normalizePhoneNumber(rawValue)

  if (!normalized) {
    return required ? `${label} wajib diisi.` : null
  }

  if (!/^\+?[0-9]{7,15}$/.test(normalized)) {
    return `${label} tidak valid. Gunakan format seperti 0812... atau +62812...`
  }

  return null
}

export const getCartContact = (cart?: HttpTypes.StoreCart | null) => {
  const metadata = (cart?.metadata ?? {}) as Record<string, unknown>
  const phone = metadata[CART_CONTACT_PHONE_KEY]
  const whatsapp = metadata[CART_CONTACT_WHATSAPP_KEY]

  return {
    email: cart?.email ?? "",
    phone: typeof phone === "string" ? phone : "",
    whatsapp: typeof whatsapp === "string" ? whatsapp : "",
  }
}

export const isCartContactComplete = (
  cart?: HttpTypes.StoreCart | null
): boolean => {
  const contact = getCartContact(cart)
  return Boolean(contact.email && contact.phone && contact.whatsapp)
}

export const getCustomerWhatsapp = (
  customer?: HttpTypes.StoreCustomer | null
): string => {
  const metadata = (customer?.metadata ?? {}) as Record<string, unknown>
  const value = metadata[CUSTOMER_WHATSAPP_METADATA_KEY]
  return typeof value === "string" ? value : ""
}
