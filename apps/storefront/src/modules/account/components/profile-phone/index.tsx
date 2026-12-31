"use client"

import React, { useEffect, useActionState } from "react"

import Input from "@modules/common/components/input"
import { Text } from "@modules/common/components/ui"

import AccountInfo from "../account-info"
import { HttpTypes } from "@medusajs/types"
import { updateCustomer } from "@lib/data/customer"
import {
  CUSTOMER_WHATSAPP_METADATA_KEY,
  getCustomerWhatsapp,
  normalizePhoneNumber,
  validatePhoneNumber,
  WHATSAPP_HELPER_TEXT,
} from "@lib/util/contact"

type MyInformationProps = {
  customer: HttpTypes.StoreCustomer
}

const ProfilePhone: React.FC<MyInformationProps> = ({ customer }) => {
  const [successState, setSuccessState] = React.useState(false)

  const updateCustomerContact = async (
    _currentState: Record<string, unknown>,
    formData: FormData
  ) => {
    const phoneRaw = String(formData.get("phone") ?? "")
    const whatsappRaw = String(formData.get("whatsapp") ?? "")

    const phoneError = validatePhoneNumber(phoneRaw, "No. Telp", false)
    if (phoneError) {
      return { success: false, error: phoneError }
    }

    const whatsappError = validatePhoneNumber(
      whatsappRaw,
      "No. WhatsApp",
      false
    )
    if (whatsappError) {
      return { success: false, error: whatsappError }
    }

    const phone = normalizePhoneNumber(phoneRaw)
    const whatsapp = normalizePhoneNumber(whatsappRaw)

    try {
      await updateCustomer({
        phone: phone || null,
        metadata: {
          ...(customer.metadata ?? {}),
          [CUSTOMER_WHATSAPP_METADATA_KEY]: whatsapp || null,
        },
      })
      return { success: true, error: null }
    } catch (error) {
      return { success: false, error: String(error) }
    }
  }

  const [state, formAction] = useActionState(updateCustomerContact, {
    error: null as string | null,
    success: false,
  })

  const clearState = () => {
    setSuccessState(false)
  }

  useEffect(() => {
    setSuccessState(state.success)
  }, [state])

  const whatsapp = getCustomerWhatsapp(customer)

  return (
    <form action={formAction} className="w-full">
      <AccountInfo
        label="Kontak"
        currentInfo={
          <div className="flex flex-col items-end gap-y-1 text-right">
            <span
              className="font-semibold"
              data-testid="customer-phone-current"
            >
              No. Telp: {customer.phone || "-"}
            </span>
            <span
              className="font-semibold"
              data-testid="customer-whatsapp-current"
            >
              No. WhatsApp: {whatsapp || "-"}
            </span>
          </div>
        }
        isSuccess={successState}
        isError={!!state.error}
        errorMessage={state.error || undefined}
        clearState={clearState}
        data-testid="account-phone-editor"
      >
        <div className="grid grid-cols-1 gap-y-4">
          <Input
            label="No. Telp"
            name="phone"
            type="tel"
            autoComplete="tel"
            defaultValue={customer.phone ?? ""}
            data-testid="phone-input"
          />
          <div className="flex flex-col gap-y-2">
            <Input
              label="No. WhatsApp"
              name="whatsapp"
              type="tel"
              autoComplete="tel"
              defaultValue={whatsapp}
              data-testid="whatsapp-input"
            />
            <Text
              className="txt-small text-sware-muted"
              data-testid="whatsapp-helper-text"
            >
              {WHATSAPP_HELPER_TEXT}
            </Text>
          </div>
        </div>
      </AccountInfo>
    </form>
  )
}

export default ProfilePhone
