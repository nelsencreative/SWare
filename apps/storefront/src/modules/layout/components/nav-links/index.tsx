"use client"

import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { useParams, usePathname } from "next/navigation"
import { clx } from "@modules/common/components/ui"

const LINKS = [
  { label: "Home", href: "/" },
  { label: "Store", href: "/store" },
  { label: "SWare Hub", href: "/hub" },
  { label: "Orders", href: "/account/orders" },
  { label: "Shipping", href: "/shipping" },
  { label: "Returns", href: "/returns" },
]

const DesktopNavigation = () => {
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
    <nav aria-label="Primary" className="flex items-stretch h-full">
      {LINKS.map((link) => {
        const active = isActive(link.href)
        return (
          <LocalizedClientLink
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={clx(
              "relative flex items-center px-3 large:px-4 whitespace-nowrap font-mono text-[11px] uppercase tracking-[0.16em] transition-colors duration-150",
              active
                ? "text-sware-fg"
                : "text-sware-muted hover:text-sware-fg"
            )}
          >
            {link.label}
            {active && (
              <span
                className="absolute bottom-0 left-3 right-3 large:left-4 large:right-4 h-[2px] bg-sware-brand"
                aria-hidden="true"
              />
            )}
          </LocalizedClientLink>
        )
      })}
    </nav>
  )
}

export default DesktopNavigation
