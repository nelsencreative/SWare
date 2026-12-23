import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { clx } from "@modules/common/components/ui"

export type Crumb = {
  label: string
  href?: string
}

const Breadcrumbs = ({
  items,
  className,
}: {
  items: Crumb[]
  className?: string
}) => {
  return (
    <nav
      aria-label="Breadcrumb"
      className={clx("flex flex-wrap items-center gap-2", className)}
    >
      {items.map((item, index) => (
        <span key={`${item.label}-${index}`} className="flex items-center gap-2">
          {index > 0 && (
            <span aria-hidden="true" className="text-sware-subtle">
              /
            </span>
          )}
          {item.href ? (
            <LocalizedClientLink
              href={item.href}
              className="font-mono text-[10px] uppercase tracking-[0.16em] text-sware-muted hover:text-sware-brand transition-colors"
            >
              {item.label}
            </LocalizedClientLink>
          ) : (
            <span
              aria-current="page"
              className="font-mono text-[10px] uppercase tracking-[0.16em] text-sware-fg line-clamp-1"
            >
              {item.label}
            </span>
          )}
        </span>
      ))}
    </nav>
  )
}

export default Breadcrumbs
