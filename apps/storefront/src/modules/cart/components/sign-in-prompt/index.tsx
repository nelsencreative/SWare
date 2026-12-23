import { Button, Heading, Text } from "@modules/common/components/ui"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

const SignInPrompt = () => {
  return (
    <div className="bg-sware-surface border border-sware-border p-4 flex flex-col xsmall:flex-row gap-4 items-start xsmall:items-center justify-between">
      <div>
        <Heading level="h2" className="text-base-semi uppercase tracking-[0.08em]">
          Already have an account?
        </Heading>
        <Text className="txt-medium text-sware-muted mt-1">
          Sign in for a better experience.
        </Text>
      </div>
      <div>
        <LocalizedClientLink href="/account">
          <Button variant="secondary" className="h-10" data-testid="sign-in-button">
            Sign in
          </Button>
        </LocalizedClientLink>
      </div>
    </div>
  )
}

export default SignInPrompt
