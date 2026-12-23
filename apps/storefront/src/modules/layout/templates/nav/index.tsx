import { Suspense } from "react"

import { listLocales } from "@lib/data/locales"
import { getLocale } from "@lib/data/locale-actions"
import { listRegions } from "@lib/data/regions"
import { StoreRegion } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import ThemeSwitcher from "@modules/common/components/theme-switcher"
import CartButton from "@modules/layout/components/cart-button"
import DesktopNavigation from "@modules/layout/components/nav-links"
import Search from "@modules/layout/components/search"
import SideMenu from "@modules/layout/components/side-menu"
import StoreLogo from "@modules/layout/components/store-logo"
import Ticker from "@modules/layout/components/ticker"

export default async function Nav() {
  const [regions, locales, currentLocale] = await Promise.all([
    listRegions().then((regions: StoreRegion[]) => regions),
    listLocales(),
    getLocale(),
  ])

  return (
    <div className="sticky top-0 inset-x-0 z-50">
      <Ticker />
      <header className="relative bg-sware-bg border-b border-sware-border">
        <nav
          className="content-container flex items-stretch justify-between h-16 w-full"
          aria-label="Main"
        >
          <div className="flex flex-1 items-stretch min-w-0 small:-ml-6">
            <div className="flex h-full items-center border-r border-sware-border pr-2 xsmall:pr-3 small:hidden">
              <SideMenu
                regions={regions}
                locales={locales}
                currentLocale={currentLocale}
              />
            </div>

            <div className="sware-hatch flex flex-1 items-stretch h-full min-w-0 overflow-hidden px-2 xsmall:px-3 small:px-0">
              <LocalizedClientLink
                href="/"
                className="flex items-center h-full shrink-0 gap-2 pr-2 text-lg font-semibold uppercase tracking-[-0.04em] text-sware-fg hover:text-sware-brand transition-colors xsmall:pr-3 small:pl-10 small:pr-4"
                data-testid="nav-store-link"
              >
                <StoreLogo />
                <span className="flex items-center gap-1 whitespace-nowrap">
                  SWare
                  <span
                    className="inline-block h-2 w-2 -translate-y-1.5 bg-sware-brand"
                    aria-hidden="true"
                  />
                </span>
              </LocalizedClientLink>

              <div className="hidden small:flex h-full">
                <DesktopNavigation />
              </div>
            </div>
          </div>

          <div className="flex items-stretch h-full border-l border-sware-border divide-x divide-sware-border shrink-0">
            <div className="flex h-full items-center justify-center shrink-0 min-w-[44px] px-3 xsmall:px-4 small:min-w-[56px] medium:min-w-[132px]">
              <Search />
            </div>
            <div className="hidden small:flex items-center px-3">
              <ThemeSwitcher />
            </div>
            <LocalizedClientLink
              className="hidden small:flex items-center px-4 font-mono text-[11px] uppercase tracking-[0.16em] text-sware-muted hover:text-sware-fg transition-colors whitespace-nowrap"
              href="/account"
              data-testid="nav-account-link"
            >
              Account
            </LocalizedClientLink>
            <div className="flex h-full items-center justify-center shrink-0 min-w-[68px] px-3 xsmall:px-4 small:min-w-[92px]">
              <Suspense
                fallback={
                  <LocalizedClientLink
                    className="flex h-full items-center whitespace-nowrap font-mono text-[11px] uppercase tracking-[0.12em] text-sware-fg hover:text-sware-brand"
                    href="/cart"
                    data-testid="nav-cart-link"
                  >
                    Cart (0)
                  </LocalizedClientLink>
                }
              >
                <CartButton />
              </Suspense>
            </div>
          </div>
        </nav>
      </header>
    </div>
  )
}
