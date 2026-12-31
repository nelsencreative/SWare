"use client"
import { setDigitalContact } from "@lib/data/cart"
import {
  getCartContact,
  getCustomerWhatsapp,
  isCartContactComplete,
  WHATSAPP_HELPER_TEXT,
} from "@lib/util/contact"
import { CheckCircleSolid } from "@medusajs/icons"
import { HttpTypes } from "@medusajs/types"
import Divider from "@modules/common/components/divider"
import Input from "@modules/common/components/input"
import { Heading, Text } from "@modules/common/components/ui"
import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation"
import { useActionState, useState } from "react"
import ErrorMessage from "../error-message"
import { SubmitButton } from "../submit-button"

const Addresses = ({
  cart,
  customer,
}: {
  cart: HttpTypes.StoreCart | null
  customer: HttpTypes.StoreCustomer | null
}) => {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const { countryCode } = useParams<{ countryCode: string }>()

  const isOpen = searchParams.get("step") === "address"
  const handleEdit = () => {
    router.push(pathname + "?step=address")
  }

  const [message, formAction] = useActionState(setDigitalContact, null)
  const hasCompleted = isCartContactComplete(cart)
  const contact = getCartContact(cart)
  const initialEmail = contact.email || customer?.email || ""
  const initialPhone = contact.phone || customer?.phone || ""
  const initialWhatsapp =
    contact.whatsapp || getCustomerWhatsapp(customer) || ""
  const [email, setEmail] = useState(initialEmail)
  const [phone, setPhone] = useState(initialPhone)
  const [whatsapp, setWhatsapp] = useState(initialWhatsapp)

  return (
    <div className="bg-transparent">
      <div className="flex flex-row items-center justify-between mb-6">
        <Heading
          level="h2"
          className="flex flex-row text-3xl-regular gap-x-2 items-baseline"
        >
          Kontak
          {!isOpen && hasCompleted && <CheckCircleSolid />}
        </Heading>
        {!isOpen && hasCompleted && (
          <Text>
            <button
              onClick={handleEdit}
              className="text-ui-fg-interactive hover:text-ui-fg-interactive-hover"
              data-testid="edit-address-button"
            >
              Edit
            </button>
          </Text>
        )}
      </div>
      {isOpen ? (
        <form action={formAction}>
          <div className="pb-8">
            <Text className="txt-medium text-ui-fg-subtle mb-4">
              Masukkan detail kontak untuk informasi order dan pembayaran.
            </Text>
            <input type="hidden" name="country_code" value={countryCode} />
            <div className="grid grid-cols-1 gap-y-4">
              <Input
                label="Email"
                name="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
                data-testid="customer-email-input"
              />
              <Input
                label="No. Telp"
                name="phone"
                type="tel"
                autoComplete="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                required
                data-testid="customer-phone-input"
              />
              <div className="flex flex-col gap-y-2">
                <Input
                  label="No. WhatsApp"
                  name="whatsapp"
                  type="tel"
                  autoComplete="tel"
                  value={whatsapp}
                  onChange={(event) => setWhatsapp(event.target.value)}
                  required
                  data-testid="customer-whatsapp-input"
                />
                <Text
                  className="txt-small text-sware-muted"
                  data-testid="whatsapp-helper-text"
                >
                  {WHATSAPP_HELPER_TEXT}
                </Text>
              </div>
            </div>
            <SubmitButton
              className="mt-6"
              data-testid="submit-address-button"
            >
              Lanjut ke pembayaran
            </SubmitButton>
            <ErrorMessage
              error={message}
              data-testid="address-error-message"
            />
          </div>
        </form>
      ) : (
        <div className="text-small-regular">
          {hasCompleted ? (
            <div
              className="grid grid-cols-1 gap-4 xsmall:grid-cols-3"
              data-testid="digital-contact-summary"
            >
              <div>
                <Text className="txt-medium-plus text-ui-fg-base mb-1">
                  Email
                </Text>
                <Text className="txt-medium text-ui-fg-subtle break-all">
                  {contact.email}
                </Text>
              </div>
              <div>
                <Text className="txt-medium-plus text-ui-fg-base mb-1">
                  No. Telp
                </Text>
                <Text
                  className="txt-medium text-ui-fg-subtle"
                  data-testid="summary-phone"
                >
                  {contact.phone}
                </Text>
              </div>
              <div>
                <Text className="txt-medium-plus text-ui-fg-base mb-1">
                  No. WhatsApp
                </Text>
                <Text
                  className="txt-medium text-ui-fg-subtle"
                  data-testid="summary-whatsapp"
                >
                  {contact.whatsapp}
                </Text>
              </div>
            </div>
          ) : (
            <Text className="txt-medium text-ui-fg-subtle">
              Lengkapi kontak terlebih dahulu.
            </Text>
          )}
        </div>
      )}
      <Divider className="mt-8" />
    </div>
  )
}

export default Addresses
