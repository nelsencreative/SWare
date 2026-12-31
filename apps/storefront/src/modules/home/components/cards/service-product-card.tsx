import LocalizedClientLink from "@modules/common/components/localized-client-link"
import ImagePlaceholder from "@modules/common/components/image-placeholder"
import { clx } from "@modules/common/components/ui"
import QuickAddToCartButton from "@modules/products/components/quick-add-to-cart"

type ServiceProductCardProps = {
  product: {
    id: string
    title: string
    handle: string
    description?: string | null
    thumbnail?: string | null
    metadata?: Record<string, unknown> | null
    variants?: Array<{
      id?: string
      manage_inventory?: boolean | null
      inventory_quantity?: number | null
      allow_backorder?: boolean | null
    }> | null
  }
  categoryName?: string
}

const ServiceProductCard = ({
  product,
  categoryName,
}: ServiceProductCardProps) => {
  const metadata = (product.metadata ?? {}) as Record<string, unknown>
  const summary =
    typeof metadata.summary === "string" && metadata.summary.trim()
      ? metadata.summary
      : product.description?.split("\n")[0] ?? "Layanan digital dari Nelsen Creative."
  const category =
    categoryName ||
    (typeof metadata.service_group === "string"
      ? metadata.service_group
      : "Layanan Digital")

  return (
    <article className="group flex h-full flex-col border-r border-b border-sware-border bg-sware-raised">
      <LocalizedClientLink
        href={`/products/${product.handle}`}
        className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sware-brand"
      >
        <ImagePlaceholder
          label="Image"
          className="aspect-[4/3] w-full border-0 border-b border-sware-border"
          data-testid={`home-product-image-${product.handle}`}
        />
      </LocalizedClientLink>

      <div className="flex flex-1 flex-col gap-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="eyebrow">{category}</span>
        </div>

        <div className="flex flex-col gap-2">
          <h3 className="text-xl font-semibold tracking-tight leading-tight text-sware-fg group-hover:text-sware-brand transition-colors">
            {product.title}
          </h3>
          <p className="text-small-regular text-sware-muted">{summary}</p>
        </div>

        <div className="mt-auto flex flex-col gap-3 pt-2">
          <QuickAddToCartButton
            variantId={product.variants?.[0]?.id}
            disabled={!product.variants?.[0]?.id}
          />
          <LocalizedClientLink
            href={`/products/${product.handle}`}
            className={clx(
              "inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-sware-fg",
              "border-b border-sware-border pb-1 transition-colors hover:border-sware-brand hover:text-sware-brand"
            )}
          >
            Lihat detail <span aria-hidden="true">&rarr;</span>
          </LocalizedClientLink>
        </div>
      </div>
    </article>
  )
}

export default ServiceProductCard
