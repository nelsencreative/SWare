"use client"

import { Dialog, Transition } from "@headlessui/react"
import { ArrowRightMini, XMark } from "@medusajs/icons"
import { HttpTypes } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import ThemeSwitcher from "@modules/common/components/theme-switcher"
import { clx } from "@modules/common/components/ui"
import { useParams, usePathname } from "next/navigation"
import { Fragment, useState } from "react"
import CountrySelect from "../country-select"
import LanguageSelect from "../language-select"
import { Locale } from "@lib/data/locales"
import useToggleState from "@lib/hooks/use-toggle-state"

const SideMenuItems = [
  { name: "Home", href: "/" },
  { name: "Store", href: "/store" },
  { name: "SWare Hub", href: "/hub" },
  { name: "Orders", href: "/account/orders" },
  { name: "Testimoni", href: "/testimoni" },
  { name: "Account", href: "/account" },
  { name: "Cart", href: "/cart" },
  { name: "Shipping", href: "/shipping" },
  { name: "Returns", href: "/returns" },
]

type SideMenuProps = {
  regions: HttpTypes.StoreRegion[] | null
  locales: Locale[] | null
  currentLocale: string | null
}

const SideMenu = ({ regions, locales, currentLocale }: SideMenuProps) => {
  const countryToggleState = useToggleState()
  const languageToggleState = useToggleState()
  const [open, setOpen] = useState(false)
  const pathname = usePathname()
  const { countryCode } = useParams<{ countryCode: string }>()

  const isActive = (href: string) => {
    const base = `/${countryCode}`
    if (href === "/") {
      return pathname === base || pathname === `${base}/`
    }
    return pathname === `${base}${href}` || pathname.startsWith(`${base}${href}/`)
  }

  return (
    <div className="h-full flex items-center">
      <button
        type="button"
        data-testid="nav-menu-button"
        aria-label="Open menu"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="flex flex-col gap-1.5 p-1 text-sware-fg hover:text-sware-brand transition-colors"
      >
        <span className="block h-px w-5 bg-current" aria-hidden="true" />
        <span className="block h-px w-5 bg-current" aria-hidden="true" />
        <span className="block h-px w-5 bg-current" aria-hidden="true" />
      </button>

      <Transition show={open} as={Fragment}>
        <Dialog as="div" className="relative z-[75]" onClose={() => setOpen(false)}>
          <Transition.Child
            as={Fragment}
            enter="ease-out duration-200"
            enterFrom="opacity-0"
            enterTo="opacity-100"
            leave="ease-in duration-150"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <div className="fixed inset-0 bg-sware-strong/60" aria-hidden="true" />
          </Transition.Child>

          <div className="fixed inset-0 overflow-hidden">
            <div className="pointer-events-none fixed inset-y-0 left-0 flex max-w-full">
              <Transition.Child
                as={Fragment}
                enter="transform transition ease-out duration-200"
                enterFrom="-translate-x-full"
                enterTo="translate-x-0"
                leave="transform transition ease-in duration-150"
                leaveFrom="translate-x-0"
                leaveTo="-translate-x-full"
              >
                <Dialog.Panel
                  className="pointer-events-auto w-screen max-w-[320px] h-full"
                  data-testid="nav-menu-popup"
                >
                  <div className="flex h-full flex-col justify-between bg-sware-bg border-r border-sware-border text-sware-fg">
                    <div>
                      <div className="flex items-center justify-between h-16 px-5 border-b border-sware-border">
                        <span className="text-lg font-semibold uppercase tracking-[-0.04em]">
                          SWare
                          <span
                            className="inline-block ml-1 h-2 w-2 -translate-y-1.5 bg-sware-brand"
                            aria-hidden="true"
                          />
                        </span>
                        <button
                          type="button"
                          data-testid="close-menu-button"
                          onClick={() => setOpen(false)}
                          aria-label="Close menu"
                          className="p-1 text-sware-muted hover:text-sware-fg"
                        >
                          <XMark />
                        </button>
                      </div>
                      <ul className="flex flex-col divide-y divide-sware-border">
                        {SideMenuItems.map((item) => {
                          const active = isActive(item.href)
                          return (
                            <li key={item.name}>
                              <LocalizedClientLink
                                href={item.href}
                                onClick={() => setOpen(false)}
                                aria-current={active ? "page" : undefined}
                                className={clx(
                                  "flex items-center justify-between px-5 py-4 text-2xl font-medium tracking-tight transition-colors",
                                  active
                                    ? "text-sware-brand"
                                    : "text-sware-fg hover:text-sware-brand"
                                )}
                                data-testid={`${item.name.toLowerCase()}-link`}
                              >
                                {item.name}
                                <ArrowRightMini
                                  className={clx(
                                    "transition-transform duration-150",
                                    active ? "text-sware-brand" : "text-sware-subtle"
                                  )}
                                />
                              </LocalizedClientLink>
                            </li>
                          )
                        })}
                      </ul>
                    </div>

                    <div className="flex flex-col border-t border-sware-border">
                      <div className="flex items-center justify-between gap-4 px-5 py-4">
                        <span className="eyebrow">Theme</span>
                        <ThemeSwitcher compact />
                      </div>
                      {!!locales?.length && (
                        <div
                          className="flex justify-between items-center px-5 py-3 border-t border-sware-border"
                          onMouseEnter={languageToggleState.open}
                          onMouseLeave={languageToggleState.close}
                        >
                          <LanguageSelect
                            toggleState={languageToggleState}
                            locales={locales}
                            currentLocale={currentLocale}
                          />
                          <ArrowRightMini
                            className={clx(
                              "text-sware-subtle transition-transform duration-150",
                              languageToggleState.state ? "-rotate-90" : ""
                            )}
                          />
                        </div>
                      )}
                      <div
                        className="flex justify-between items-center px-5 py-3 border-t border-sware-border"
                        onMouseEnter={countryToggleState.open}
                        onMouseLeave={countryToggleState.close}
                      >
                        {regions && (
                          <CountrySelect
                            toggleState={countryToggleState}
                            regions={regions}
                          />
                        )}
                        <ArrowRightMini
                          className={clx(
                            "text-sware-subtle transition-transform duration-150",
                            countryToggleState.state ? "-rotate-90" : ""
                          )}
                        />
                      </div>
                      <span className="px-5 py-4 font-mono text-[10px] uppercase tracking-[0.14em] text-sware-subtle">
                        © {new Date().getFullYear()} SWare. All rights reserved.
                      </span>
                    </div>
                  </div>
                </Dialog.Panel>
              </Transition.Child>
            </div>
          </div>
        </Dialog>
      </Transition>
    </div>
  )
}

export default SideMenu
