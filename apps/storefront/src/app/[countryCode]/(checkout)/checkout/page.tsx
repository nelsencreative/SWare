import { retrieveCart } from "@lib/data/cart"
import { retrieveCustomer } from "@lib/data/customer"
import PaymentWrapper from "@modules/checkout/components/payment-wrapper"
import CheckoutForm from "@modules/checkout/templates/checkout-form"
import CheckoutSummary from "@modules/checkout/templates/checkout-summary"
import { Metadata } from "next"
import { notFound } from "next/navigation"

export const metadata: Metadata = {
  title: "Checkout",
}

export default async function Checkout() {
  const cart = await retrieveCart()

  if (!cart) {
    return notFound()
  }

  const customer = await retrieveCustomer()

  return (
    <div className="content-container py-8 small:py-10">
      <header className="border-b border-sware-border pb-6 mb-8">
        <span className="eyebrow">Checkout</span>
        <h1 className="mt-2 text-4xl small:text-5xl font-semibold uppercase tracking-[-0.04em] text-sware-fg">
          Complete order
        </h1>
      </header>
      <div className="grid grid-cols-1 small:grid-cols-[1fr_400px] gap-x-16 gap-y-10">
        <PaymentWrapper cart={cart}>
          <CheckoutForm cart={cart} customer={customer} />
        </PaymentWrapper>
        <div className="small:border-l border-sware-border">
          <CheckoutSummary cart={cart} />
        </div>
      </div>
    </div>
  )
}
