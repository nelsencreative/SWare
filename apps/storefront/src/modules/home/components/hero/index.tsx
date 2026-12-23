import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { HttpTypes } from "@medusajs/types"

const Hero = ({
  categories,
  countryCode,
}: {
  categories: HttpTypes.StoreProductCategory[]
  countryCode: string
}) => {
  const roots = categories
    .filter((category) => !category.parent_category_id)
    .slice(0, 6)

  return (
    <section className="border-b border-sware-border">
      <div className="content-container">
        <div className="grid grid-cols-1 small:grid-cols-12">
          <div className="small:col-span-8 py-12 small:py-24 small:pr-10 small:border-r border-sware-border flex flex-col justify-center gap-8">
            <span className="eyebrow">SWare / Editorial commerce</span>
            <h1 className="text-[2.75rem] leading-[0.92] xsmall:text-6xl small:text-7xl large:text-8xl font-semibold uppercase tracking-[-0.045em] text-sware-fg">
              Shop the
              <br />
              <span className="font-serif italic font-normal normal-case text-sware-brand tracking-[-0.02em]">
                catalogue.
              </span>
            </h1>
            <p className="max-w-lg text-base-regular text-sware-muted">
              Every product in the SWare store, organised by category and
              collection. Prices, regions, variants, and stock are loaded live
              from the store backend.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <LocalizedClientLink
                href="/store"
                className="inline-flex h-12 items-center justify-center bg-sware-brand px-6 font-medium uppercase tracking-[0.08em] text-white text-sm transition-colors hover:bg-sware-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sware-brand focus-visible:ring-offset-2 focus-visible:ring-offset-sware-bg"
              >
                Shop all products
              </LocalizedClientLink>
              <a
                href="#categories"
                className="inline-flex h-12 items-center border border-sware-border px-6 font-mono text-[11px] uppercase tracking-[0.16em] text-sware-fg transition-colors hover:border-sware-brand hover:text-sware-brand"
              >
                Browse categories
              </a>
            </div>
          </div>

          <div className="hidden small:flex small:col-span-4 flex-col justify-between py-24">
            <div>
              <div className="flex items-center justify-between border-b border-sware-border pb-3 pl-10">
                <span className="eyebrow">Catalogue index</span>
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-sware-subtle">
                  {countryCode.toUpperCase()}
                </span>
              </div>
              {roots.length > 0 ? (
                <ul className="divide-y divide-sware-border">
                  {roots.map((category, index) => (
                    <li key={category.id}>
                      <LocalizedClientLink
                        href={`/categories/${category.handle}`}
                        className="group flex items-center justify-between py-4 pl-10"
                      >
                        <span className="flex items-baseline gap-3">
                          <span className="font-mono text-[10px] text-sware-subtle">
                            {String(index + 1).padStart(2, "0")}
                          </span>
                          <span className="text-lg font-medium tracking-tight text-sware-fg group-hover:text-sware-brand transition-colors">
                            {category.name}
                          </span>
                        </span>
                        <span
                          aria-hidden="true"
                          className="text-sware-subtle group-hover:text-sware-brand transition-colors"
                        >
                          &rarr;
                        </span>
                      </LocalizedClientLink>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="py-4 pl-10 text-small-regular text-sware-muted">
                  Explore the full product catalogue in the store.
                </p>
              )}
            </div>
            <div className="flex items-center justify-between border-t border-sware-border pt-3 pl-10 font-mono text-[10px] uppercase tracking-[0.16em] text-sware-subtle">
              <span>Live store data</span>
              <span className="text-sware-brand">/ 01</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default Hero
