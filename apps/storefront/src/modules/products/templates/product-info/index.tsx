import { HttpTypes } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

// ponytail: description lives next to the title on the PDP; no extra abstraction.
const ProductInfo = ({ product }: { product: HttpTypes.StoreProduct }) => {
  const metadata = (product.metadata ?? {}) as Record<string, unknown>
  const serviceGroup =
    typeof metadata.service_group === "string" ? metadata.service_group : null

  return (
    <div id="product-info" className="border-b border-sware-border pb-8">
      <div className="flex flex-col gap-y-4 small:pl-10">
        {serviceGroup && (
          <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-sware-muted">
            {serviceGroup} / Produk Digital
          </span>
        )}
        {!serviceGroup && product.collection && (
          <LocalizedClientLink
            href={`/collections/${product.collection.handle}`}
            className="font-mono text-[10px] uppercase tracking-[0.2em] text-sware-muted hover:text-sware-brand transition-colors"
          >
            {product.collection.title}
          </LocalizedClientLink>
        )}
        <h1
          className="text-3xl small:text-4xl font-semibold tracking-[-0.03em] leading-[1.05] text-sware-fg"
          data-testid="product-title"
        >
          {product.title}
        </h1>
        {product.description && (
          <p
            className="text-base-regular text-sware-muted whitespace-pre-line max-w-prose"
            data-testid="product-description"
          >
            {product.description}
          </p>
        )}
      </div>
    </div>
  )
}

export default ProductInfo
