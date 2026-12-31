import type { HttpTypes } from "@medusajs/types"
import SectionHeading from "@modules/common/components/section-heading"
import ServiceProductCard from "@modules/home/components/cards/service-product-card"

type HomeProductsProps = {
  products: HttpTypes.StoreProduct[]
  categoryByProductId: Map<string, HttpTypes.StoreProductCategory>
}

const HomeProducts = ({
  products,
  categoryByProductId,
}: HomeProductsProps) => {
  const orderedProducts = [...products].sort((a, b) => {
    const aTime = a.created_at ? new Date(a.created_at).getTime() : 0
    const bTime = b.created_at ? new Date(b.created_at).getTime() : 0
    return aTime - bTime
  })

  return (
    <section
      id="layanan"
      className="border-b border-sware-border py-10 small:py-14"
      aria-labelledby="products-heading"
    >
      <div className="content-container">
        <SectionHeading
          eyebrow="02 / Produk dan layanan"
          title="Pilih layanan"
          emphasis="digital Anda."
          actionLabel="Semua produk"
          actionHref="/store"
        />
        {orderedProducts.length ? (
          <ul className="grid grid-cols-1 xsmall:grid-cols-2 small:grid-cols-4 border-t border-l border-sware-border">
            {orderedProducts.map((product) => (
              <li key={product.id} className="min-w-0">
                <ServiceProductCard
                  product={product}
                  categoryName={categoryByProductId.get(product.id)?.name}
                />
              </li>
            ))}
          </ul>
        ) : (
          <p className="border border-sware-border bg-sware-raised p-6 text-small-regular text-sware-muted">
            Belum ada produk aktif. Silakan periksa kembali nanti.
          </p>
        )}
      </div>
    </section>
  )
}

export default HomeProducts
