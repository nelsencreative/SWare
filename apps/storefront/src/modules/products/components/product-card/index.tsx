import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { clx } from "@modules/common/components/ui"

const ProductCard = ({
  href,
  title,
  media,
  price,
  badge,
  className,
}: {
  href: string
  title: string
  media: React.ReactNode
  price?: React.ReactNode
  badge?: React.ReactNode
  className?: string
}) => {
  return (
    <LocalizedClientLink
      href={href}
      className={clx(
        "group flex h-full flex-col bg-sware-bg transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sware-brand",
        className
      )}
      data-testid="product-wrapper"
    >
      <div className="relative">
        {media}
        {badge && (
          <div className="absolute left-3 top-3 z-10 flex gap-1">{badge}</div>
        )}
      </div>
      <div className="flex flex-1 flex-col justify-between gap-2 p-3 xsmall:p-4">
        <h3
          className="text-sm font-medium leading-snug tracking-tight text-sware-fg line-clamp-2 group-hover:text-sware-brand transition-colors"
          data-testid="product-title"
        >
          {title}
        </h3>
        {price && (
          <div className="flex items-baseline justify-between gap-2 text-small-regular">
            {price}
          </div>
        )}
      </div>
    </LocalizedClientLink>
  )
}

export default ProductCard
