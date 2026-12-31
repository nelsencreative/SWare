import { listCategories } from "@lib/data/categories"
import { listCollections } from "@lib/data/collections"
import { clx } from "@modules/common/components/ui"
import NeedHelp from "@modules/common/components/need-help"

import LocalizedClientLink from "@modules/common/components/localized-client-link"

export default async function Footer() {
  const [{ collections }, productCategories] = await Promise.all([
    listCollections({ fields: "id,handle,title" }),
    listCategories({
      fields:
        "id,name,handle,parent_category_id,category_children.id,category_children.name,category_children.handle",
    }),
  ])

  const linkClass =
    "text-small-regular text-sware-muted hover:text-sware-brand transition-colors"
  const headingClass = "font-mono text-[10px] uppercase tracking-[0.2em] text-sware-fg"

  return (
    <footer className="border-t border-sware-border w-full bg-sware-bg mt-16">
      <div className="content-container w-full">
        <div className="grid grid-cols-2 small:grid-cols-12 border-b border-sware-border">
          <div className="col-span-2 small:col-span-4 py-10 small:py-14 pr-6 small:border-r border-sware-border">
            <LocalizedClientLink
              href="/"
              className="inline-flex items-center gap-1 text-2xl font-semibold uppercase tracking-[-0.04em] text-sware-fg hover:text-sware-brand transition-colors"
              data-testid="footer-store-link"
            >
              SWare
              <span
                className="inline-block h-2 w-2 -translate-y-1.5 bg-sware-brand"
                aria-hidden="true"
              />
            </LocalizedClientLink>
            <p className="mt-4 max-w-xs text-small-regular text-sware-muted">
              Shop the full SWare catalogue by collection and category. Real-time
              pricing, regions, and stock come straight from the store backend.
            </p>
          </div>

          <div className="col-span-1 small:col-span-2 py-10 small:py-14 px-4 small:px-6 small:border-r border-sware-border">
            <span className={headingClass}>Shop</span>
            <ul className="mt-4 flex flex-col gap-2">
              <li>
                <LocalizedClientLink href="/store" className={linkClass}>
                  All products
                </LocalizedClientLink>
              </li>
              <li>
                <LocalizedClientLink href="/search" className={linkClass}>
                  Search
                </LocalizedClientLink>
              </li>
              <li>
                <LocalizedClientLink href="/account" className={linkClass}>
                  Account
                </LocalizedClientLink>
              </li>
              <li>
                <LocalizedClientLink href="/cart" className={linkClass}>
                  Cart
                </LocalizedClientLink>
              </li>
            </ul>
          </div>

          <div className="col-span-1 small:col-span-2 py-10 small:py-14 px-4 small:px-6 small:border-r border-sware-border">
            <span className={headingClass}>Categories</span>
            {productCategories && productCategories.length > 0 ? (
              <ul
                className="mt-4 flex flex-col gap-2"
                data-testid="footer-categories"
              >
                {productCategories
                  .filter((c) => !c.parent_category_id)
                  .slice(0, 6)
                  .map((c) => (
                    <li key={c.id}>
                      <LocalizedClientLink
                        href={`/categories/${c.handle}`}
                        className={linkClass}
                        data-testid="category-link"
                      >
                        {c.name}
                      </LocalizedClientLink>
                    </li>
                  ))}
              </ul>
            ) : (
              <p className="mt-4 text-small-regular text-sware-subtle">
                Browse categories in the store.
              </p>
            )}
          </div>

          <div className="col-span-1 small:col-span-2 py-10 small:py-14 px-4 small:px-6 small:border-r border-sware-border">
            <span className={headingClass}>Collections</span>
            {collections && collections.length > 0 ? (
              <ul className="mt-4 flex flex-col gap-2">
                {collections.slice(0, 6).map((c) => (
                  <li key={c.id}>
                    <LocalizedClientLink
                      href={`/collections/${c.handle}`}
                      className={clx(linkClass)}
                    >
                      {c.title}
                    </LocalizedClientLink>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-small-regular text-sware-subtle">
                Browse collections in the store.
              </p>
            )}
          </div>

          <div className="col-span-2 small:col-span-2 py-10 small:py-14 small:px-6">
            <span className={headingClass}>Support</span>
            <ul className="mt-4 flex flex-col gap-2">
              <li>
                <LocalizedClientLink href="/shipping" className={linkClass}>
                  Shipping information
                </LocalizedClientLink>
              </li>
              <li>
                <LocalizedClientLink href="/returns" className={linkClass}>
                  Return policy
                </LocalizedClientLink>
              </li>
              <li>
                <LocalizedClientLink href="/terms" className={linkClass}>
                  Terms of service
                </LocalizedClientLink>
              </li>
              <li>
                <LocalizedClientLink href="/privacy" className={linkClass}>
                  Privacy policy
                </LocalizedClientLink>
              </li>
              <li>
                <LocalizedClientLink href="/contact" className={linkClass}>
                  Contact
                </LocalizedClientLink>
              </li>
              <li>
                <LocalizedClientLink href="/testimoni" className={linkClass}>
                  Testimoni
                </LocalizedClientLink>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-b border-sware-border py-5">
          <NeedHelp source="footer" />
        </div>

        <div className="flex flex-col xsmall:flex-row gap-2 xsmall:items-center justify-between py-5 font-mono text-[10px] uppercase tracking-[0.16em] text-sware-subtle">
          <span>© {new Date().getFullYear()} SWare. All rights reserved.</span>
          <span>SWare storefront</span>
        </div>
      </div>
    </footer>
  )
}
