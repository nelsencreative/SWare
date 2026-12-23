import { Button, Container, Text } from "@modules/common/components/ui"
import { cookies as nextCookies } from "next/headers"

async function ProductOnboardingCta() {
  const cookies = await nextCookies()

  const isOnboarding = cookies.get("_medusa_onboarding")?.value === "true"

  if (!isOnboarding) {
    return null
  }

  return (
    <Container className="h-full bg-sware-surface w-full p-6 rounded-none border border-sware-border small:ml-10 small:w-[calc(100%-2.5rem)]">
      <div className="flex flex-col gap-y-4">
        <Text className="text-sware-fg text-large-semi">
          Your demo product was successfully created.
        </Text>
        <Text className="text-sware-muted text-small-regular">
          You can now continue setting up your store in the admin.
        </Text>
        <a href="http://localhost:7001/a/orders?onboarding_step=create_order_nextjs">
          <Button className="w-full">Continue setup in admin</Button>
        </a>
      </div>
    </Container>
  )
}

export default ProductOnboardingCta
