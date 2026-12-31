import { HttpTypes } from "@medusajs/types"
import { Text } from "@modules/common/components/ui"

type OrderDetailsProps = {
  order: HttpTypes.StoreOrder
  showStatus?: boolean
}

const OrderDetails = ({ order, showStatus }: OrderDetailsProps) => {
  const metadata = (order.metadata ?? {}) as Record<string, unknown>
  const phone =
    typeof metadata.customer_phone === "string" && metadata.customer_phone
      ? metadata.customer_phone
      : order.shipping_address?.phone || null
  const whatsapp =
    typeof metadata.customer_whatsapp === "string" &&
    metadata.customer_whatsapp
      ? metadata.customer_whatsapp
      : null

  const formatStatus = (str: string) => {
    const formatted = str.split("_").join(" ")

    return formatted.slice(0, 1).toUpperCase() + formatted.slice(1)
  }

  return (
    <div>
      <Text>
        We have sent the order confirmation details to{" "}
        <span
          className="text-ui-fg-medium-plus font-semibold"
          data-testid="order-email"
        >
          {order.email}
        </span>
        .
      </Text>
      {(phone || whatsapp) && (
        <div className="mt-2 flex flex-col gap-y-1 text-ui-fg-base">
          {phone && (
            <Text>
              No. Telp:{" "}
              <span className="font-semibold" data-testid="order-contact-phone">
                {phone}
              </span>
            </Text>
          )}
          {whatsapp && (
            <Text>
              No. WhatsApp:{" "}
              <span
                className="font-semibold"
                data-testid="order-contact-whatsapp"
              >
                {whatsapp}
              </span>
            </Text>
          )}
        </div>
      )}
      <Text className="mt-2">
        Order date:{" "}
        <span data-testid="order-date">
          {new Date(order.created_at).toDateString()}
        </span>
      </Text>
      <Text className="mt-2 text-ui-fg-interactive">
        Order number: <span data-testid="order-id">{order.display_id}</span>
      </Text>

      <div className="flex items-center text-compact-small gap-x-4 mt-4">
        {showStatus && (
          <>
            <Text>
              Order status:{" "}
              <span className="text-ui-fg-subtle " data-testid="order-status">
                {formatStatus(order.fulfillment_status)}
              </span>
            </Text>
            <Text>
              Payment status:{" "}
              <span
                className="text-ui-fg-subtle "
                sata-testid="order-payment-status"
              >
                {formatStatus(order.payment_status)}
              </span>
            </Text>
          </>
        )}
      </div>
    </div>
  )
}

export default OrderDetails
