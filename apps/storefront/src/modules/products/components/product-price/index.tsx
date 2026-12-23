import { clx } from "@modules/common/components/ui"

import { getProductPrice } from "@lib/util/get-product-price"
import { HttpTypes } from "@medusajs/types"

export default function ProductPrice({
  product,
  variant,
}: {
  product: HttpTypes.StoreProduct
  variant?: HttpTypes.StoreProductVariant
}) {
  const { cheapestPrice, variantPrice } = getProductPrice({
    product,
    variantId: variant?.id,
  })

  const selectedPrice = variant ? variantPrice : cheapestPrice

  if (!selectedPrice) {
    return <div className="block w-32 h-9 bg-sware-surface animate-pulse" />
  }

  return (
    <div className="flex flex-col text-sware-fg">
      <span
        className={clx("text-2xl font-semibold tracking-tight", {
          "text-sware-brand": selectedPrice.price_type === "sale",
        })}
      >
        {!variant && (
          <span className="text-small-regular font-normal uppercase tracking-[0.14em] text-sware-muted mr-1">
            From
          </span>
        )}
        <span
          data-testid="product-price"
          data-value={selectedPrice.calculated_price_number}
        >
          {selectedPrice.calculated_price}
        </span>
      </span>
      {selectedPrice.price_type === "sale" && (
        <div className="flex items-center gap-2 text-small-regular mt-1">
          <span className="text-sware-subtle line-through" data-testid="original-product-price" data-value={selectedPrice.original_price_number}>
            {selectedPrice.original_price}
          </span>
          <span className="text-sware-brand font-mono text-[10px] uppercase tracking-[0.12em]">
            -{selectedPrice.percentage_diff}%
          </span>
        </div>
      )}
    </div>
  )
}
