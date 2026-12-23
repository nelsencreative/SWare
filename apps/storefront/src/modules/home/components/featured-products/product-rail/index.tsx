import { listProducts } from "@lib/data/products"
import { HttpTypes } from "@medusajs/types"
import SectionHeading from "@modules/common/components/section-heading"
import ProductPreview from "@modules/products/components/product-preview"

export default async function ProductRail({
  collection,
  region,
}: {
  collection: HttpTypes.StoreCollection
  region: HttpTypes.StoreRegion
}) {
  const {
    response: { products: pricedProducts },
  } = await listProducts({
    regionId: region.id,
    queryParams: {
      collection_id: collection.id,
      fields: "*variants.calculated_price",
    },
  })

  if (!pricedProducts || !pricedProducts.length) {
    return null
  }

  return (
    <section className="content-container py-10 small:py-14">
      <SectionHeading
        eyebrow="Collection"
        title={collection.title}
        actionLabel="View collection"
        actionHref={`/collections/${collection.handle}`}
      />
      <ul className="product-grid">
        {pricedProducts.map((product) => (
          <li key={product.id}>
            <ProductPreview product={product} region={region} isFeatured />
          </li>
        ))}
      </ul>
    </section>
  )
}
