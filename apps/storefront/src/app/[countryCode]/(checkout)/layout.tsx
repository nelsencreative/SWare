import LocalizedClientLink from "@modules/common/components/localized-client-link"
import ChevronDown from "@modules/common/icons/chevron-down"

export default function CheckoutLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="w-full bg-sware-bg relative small:min-h-screen">
      <div className="h-16 bg-sware-bg border-b border-sware-border">
        <nav className="flex h-full items-center content-container justify-between">
          <LocalizedClientLink
            href="/cart"
            className="text-small-semi text-sware-muted flex items-center gap-x-2 uppercase tracking-[0.12em] flex-1 basis-0 hover:text-sware-fg transition-colors"
            data-testid="back-to-cart-link"
          >
            <ChevronDown className="rotate-90" size={16} />
            <span className="mt-px hidden small:block">Back to shopping cart</span>
            <span className="mt-px block small:hidden">Back</span>
          </LocalizedClientLink>
          <LocalizedClientLink
            href="/"
            className="flex items-center gap-1 text-lg font-semibold uppercase tracking-[-0.04em] text-sware-fg hover:text-sware-brand transition-colors"
            data-testid="store-link"
          >
            SWare
            <span
              className="inline-block h-2 w-2 -translate-y-1.5 bg-sware-brand"
              aria-hidden="true"
            />
          </LocalizedClientLink>
          <div className="flex-1 basis-0" />
        </nav>
      </div>
      <div className="relative" data-testid="checkout-container">
        {children}
      </div>
      <div className="py-5 w-full flex items-center justify-center border-t border-sware-border mt-12">
        <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-sware-subtle">
          © {new Date().getFullYear()} SWare. Checkout
        </span>
      </div>
    </div>
  )
}
