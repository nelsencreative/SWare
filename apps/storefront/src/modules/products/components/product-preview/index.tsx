import { getProductPrice } from "@lib/util/get-product-price"
import { HttpTypes } from "@medusajs/types"
import { Text } from "@modules/common/components/ui"
import ProductCard from "../product-card"
import Thumbnail from "../thumbnail"
import PreviewPrice from "./price"

export default async function ProductPreview({
  product,
  region: _region,
}: {
  product: HttpTypes.StoreProduct
  isFeatured?: boolean
  region: HttpTypes.StoreRegion
}) {
  const { cheapestPrice } = getProductPrice({
    product,
  })

  return (
    <ProductCard
      href={`/products/${product.handle}`}
      title={product.title ?? ""}
      media={
        <Thumbnail
          thumbnail={product.thumbnail}
          images={product.images}
          alt={product.title}
          size="full"
        />
      }
      badge={
        cheapestPrice?.price_type === "sale" ? (
          <span className="bg-sware-brand px-2 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-white">
            Sale
          </span>
        ) : undefined
      }
      price={
        <>
          {cheapestPrice && <PreviewPrice price={cheapestPrice} />}
          <Text as="span" className="sr-only">
            View product
          </Text>
        </>
      }
    />
  )
}
