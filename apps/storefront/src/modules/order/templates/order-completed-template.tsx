import { Heading, Text } from "@modules/common/components/ui"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { HttpTypes } from "@medusajs/types"

type OrderCompletedTemplateProps = {
  order: HttpTypes.StoreOrder
}

export default function OrderCompletedTemplate({
  order,
}: OrderCompletedTemplateProps) {
  return (
    <div className="py-16 min-h-[calc(100vh-64px)]">
      <div className="content-container flex flex-col items-start gap-y-6 max-w-2xl">
        <span className="eyebrow">Order placed</span>
        <Heading
          level="h1"
          className="flex flex-col gap-y-3 text-ui-fg-base text-4xl small:text-5xl uppercase tracking-[-0.04em]"
        >
          Thank you for your order.
        </Heading>
        <Text className="text-base text-sware-muted">
          Order #{order.display_id} has been received. Continue to view payment
          instructions and your order details.
        </Text>
        <LocalizedClientLink
          href={`/account/orders/details/${order.id}`}
          className="inline-flex h-12 items-center justify-center rounded-none bg-sware-brand px-6 text-sm font-medium uppercase tracking-[0.08em] text-white transition-colors hover:bg-sware-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sware-brand focus-visible:ring-offset-2 focus-visible:ring-offset-sware-bg"
          data-testid="continue-payment-button"
        >
          Continue payment
        </LocalizedClientLink>
      </div>
    </div>
  )
}
