import { Heading, Text } from "@modules/common/components/ui"

import InteractiveLink from "@modules/common/components/interactive-link"

const EmptyCartMessage = () => {
  return (
    <div className="py-24 small:py-32 px-2 flex flex-col justify-center items-start" data-testid="empty-cart-message">
      <span className="eyebrow">Cart</span>
      <Heading
        level="h2"
        className="flex flex-row text-3xl-semi tracking-tight gap-x-2 items-baseline mt-3"
      >
        Your cart is empty
      </Heading>
      <Text className="text-base-regular text-sware-muted mt-4 mb-6 max-w-[32rem]">
        You don&apos;t have anything in your cart. Let&apos;s change that, use
        the link below to start browsing our products.
      </Text>
      <div>
        <InteractiveLink href="/store">Explore products</InteractiveLink>
      </div>
    </div>
  )
}

export default EmptyCartMessage
