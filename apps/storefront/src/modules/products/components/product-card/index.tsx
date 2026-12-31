import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { clx } from "@modules/common/components/ui"
import { getProductDescriptionSnippet } from "@lib/util/product"
import React from "react"

const ProductCard = ({
  href,
  title,
  description,
  media,
  price,
  badge,
  action,
  className,
}: {
  href: string
  title: string
  description?: string | null
  media: React.ReactNode
  price?: React.ReactNode
  badge?: React.ReactNode
  action?: React.ReactNode
  className?: string
}) => {
  const descriptionSnippet = getProductDescriptionSnippet(description)

  return (
    <div
      className={clx(
        "group flex h-full flex-col border border-sware-border bg-sware-bg transition-colors duration-150",
        className
      )}
      data-testid="product-wrapper"
    >
      <LocalizedClientLink
        href={href}
        className="flex flex-1 flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sware-brand"
      >
        <div className="relative">
          {media}
          {badge && (
            <div className="absolute left-3 top-3 z-10 flex gap-1">
              {badge}
            </div>
          )}
        </div>
        <div className="flex flex-1 flex-col justify-between gap-2 p-3 xsmall:p-4">
          <h3
            className="text-sm font-medium leading-snug tracking-tight text-sware-fg line-clamp-2 group-hover:text-sware-brand transition-colors"
            data-testid="product-title"
          >
            {title}
          </h3>
          {descriptionSnippet && (
            <p
              className="text-xs leading-relaxed text-sware-muted line-clamp-2"
              data-testid="product-description"
            >
              {descriptionSnippet}
            </p>
          )}
          {price && (
            <div className="flex items-baseline justify-between gap-2 text-small-regular">
              {price}
            </div>
          )}
        </div>
      </LocalizedClientLink>
      {action && <div className="px-3 pb-3 xsmall:px-4 xsmall:pb-4">{action}</div>}
    </div>
  )
}

export default ProductCard
