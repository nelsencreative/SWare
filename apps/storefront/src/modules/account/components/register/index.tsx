"use client"

import { useActionState } from "react"
import Input from "@modules/common/components/input"
import { LOGIN_VIEW } from "@modules/account/templates/login-template"
import ErrorMessage from "@modules/checkout/components/error-message"
import { SubmitButton } from "@modules/checkout/components/submit-button"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { signup } from "@lib/data/customer"
import { WHATSAPP_HELPER_TEXT } from "@lib/util/contact"
import { Text } from "@modules/common/components/ui"

type Props = {
  setCurrentView: (view: LOGIN_VIEW) => void
}

const Register = ({ setCurrentView }: Props) => {
  const [message, formAction] = useActionState(signup, null)

  return (
    <div
      className="max-w-sm flex flex-col items-center"
      data-testid="register-page"
    >
      <h1 className="text-xl-semi uppercase tracking-tight mb-4">
        Create a SWare account
      </h1>
      <p className="text-center text-base-regular text-sware-muted mb-4">
        Buat akun SWare untuk melacak order dan menyimpan detail kontak.
      </p>
      {message?.state === "verification_required" && (
        <div
          className="w-full mb-4 text-center text-base-regular text-sware-fg bg-sware-surface border border-sware-border rounded-none p-4"
          data-testid="register-verification-message"
        >
          We sent a verification link to <strong>{message.email}</strong>.
          Please check your inbox to verify your email, then sign in.
        </div>
      )}
      <form className="w-full flex flex-col" action={formAction}>
        <div className="flex flex-col w-full gap-y-2">
          <Input
            label="First name"
            name="first_name"
            required
            autoComplete="given-name"
            data-testid="first-name-input"
          />
          <Input
            label="Last name"
            name="last_name"
            required
            autoComplete="family-name"
            data-testid="last-name-input"
          />
          <Input
            label="Email"
            name="email"
            required
            type="email"
            autoComplete="email"
            data-testid="email-input"
          />
          <Input
            label="No. Telp"
            name="phone"
            type="tel"
            autoComplete="tel"
            data-testid="phone-input"
          />
          <div className="flex flex-col gap-y-2">
            <Input
              label="No. WhatsApp"
              name="whatsapp"
              type="tel"
              autoComplete="tel"
              data-testid="whatsapp-input"
            />
            <Text
              className="txt-small text-sware-muted"
              data-testid="whatsapp-helper-text"
            >
              {WHATSAPP_HELPER_TEXT}
            </Text>
          </div>
          <Input
            label="Password"
            name="password"
            required
            type="password"
            autoComplete="new-password"
            data-testid="password-input"
          />
        </div>
        <ErrorMessage
          error={message?.state === "error" ? message.error : null}
          data-testid="register-error"
        />
        <span className="text-center text-sware-muted text-small-regular mt-6">
          By creating an account, you agree to SWare&apos;s{" "}
          <LocalizedClientLink href="/privacy" className="underline hover:text-sware-brand">
            Privacy Policy
          </LocalizedClientLink>{" "}
          and{" "}
          <LocalizedClientLink href="/terms" className="underline hover:text-sware-brand">
            Terms of Use
          </LocalizedClientLink>
          .
        </span>
        <SubmitButton className="w-full mt-6" data-testid="register-button">
          Join
        </SubmitButton>
      </form>
      <span className="text-center text-sware-muted text-small-regular mt-6">
        Already a member?{" "}
        <button
          onClick={() => setCurrentView(LOGIN_VIEW.SIGN_IN)}
          className="underline hover:text-sware-brand"
        >
          Sign in
        </button>
        .
      </span>
    </div>
  )
}

export default Register
