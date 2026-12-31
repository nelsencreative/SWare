import { defineWidgetConfig } from "@medusajs/admin-sdk"
import { Container, Heading, Text } from "@medusajs/ui"

type OrderContactLike = {
  id: string
  email?: string | null
  metadata?: Record<string, unknown> | null
  customer?: {
    phone?: string | null
    metadata?: Record<string, unknown> | null
  } | null
  shipping_address?: { phone?: string | null } | null
  billing_address?: { phone?: string | null } | null
}

const readString = (value: unknown): string =>
  typeof value === "string" ? value : ""

const OrderCustomerContactWidget = ({ data }: { data: OrderContactLike }) => {
  const metadata = (data.metadata ?? {}) as Record<string, unknown>
  const customerMetadata = (data.customer?.metadata ?? {}) as Record<
    string,
    unknown
  >

  const email = data.email || "-"
  const phone =
    readString(metadata.customer_phone) ||
    data.customer?.phone ||
    data.shipping_address?.phone ||
    data.billing_address?.phone ||
    "-"
  const whatsapp =
    readString(metadata.customer_whatsapp) ||
    readString(customerMetadata.whatsapp_number) ||
    "-"

  return (
    <Container className="divide-y p-0" data-testid="order-customer-contact-widget">
      <div className="px-6 py-4">
        <Heading level="h2">Kontak Pelanggan</Heading>
        <Text size="small" className="text-ui-fg-subtle">
          Detail kontak yang tercatat untuk order ini.
        </Text>
      </div>
      <div className="flex flex-col gap-4 px-6 py-5">
        <div>
          <Text size="small" className="text-ui-fg-subtle">
            Email
          </Text>
          <Text size="small" className="font-medium break-all">
            {email}
          </Text>
        </div>
        <div>
          <Text size="small" className="text-ui-fg-subtle">
            No. Telp
          </Text>
          <Text size="small" className="font-medium" data-testid="order-contact-phone">
            {phone}
          </Text>
        </div>
        <div>
          <Text size="small" className="text-ui-fg-subtle">
            No. WhatsApp
          </Text>
          <Text size="small" className="font-medium" data-testid="order-contact-whatsapp">
            {whatsapp}
          </Text>
        </div>
      </div>
    </Container>
  )
}

export const config = defineWidgetConfig({
  zone: "order.details.side.after",
})

export default OrderCustomerContactWidget
