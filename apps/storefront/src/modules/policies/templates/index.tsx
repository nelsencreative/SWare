import { convertToLocale } from "@lib/util/money"
import { formatDayRange, StorePolicies } from "@lib/util/store-policies"

export const formatShippingRate = (rate: number, currencyCode: string) =>
  rate === 0 ? "Free" : convertToLocale({ amount: rate, currency_code: currencyCode })

export const PolicyPage = ({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) => (
  <div className="content-container py-10 small:py-14" data-testid="policy-page">
    <header className="border-b border-sware-border pb-6 mb-8">
      <span className="eyebrow">Store policy</span>
      <h1 className="mt-2 text-4xl small:text-5xl font-semibold uppercase tracking-[-0.04em] text-sware-fg">
        {title}
      </h1>
    </header>
    <div className="flex flex-col gap-6 text-base-regular text-sware-fg max-w-3xl">
      {children}
    </div>
  </div>
)

export const PoliciesUnavailable = () => (
  <p className="text-sware-muted">
    Policy details for this region haven&apos;t been published yet.
  </p>
)

export const ShippingSummary = ({
  policies,
  currencyCode,
}: {
  policies: StorePolicies
  currencyCode: string
}) => (
  <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 border border-sware-border p-5">
    <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-sware-muted self-center">
      Shipping rate
    </dt>
    <dd>{formatShippingRate(policies.shippingRate, currencyCode)}</dd>
    <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-sware-muted self-center">
      Processing time
    </dt>
    <dd>{formatDayRange(policies.handlingDays)} business days</dd>
    <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-sware-muted self-center">
      Delivery time
    </dt>
    <dd>{formatDayRange(policies.transitDays)} business days after dispatch</dd>
  </dl>
)

export const PlaceholderNotice = () => (
  <p
    className="border-l-2 border-sware-brand bg-sware-surface p-4 text-small-regular text-sware-muted"
    data-testid="policy-placeholder"
  >
    This page currently shows placeholder copy and has not been replaced with
    final store text yet.
  </p>
)
