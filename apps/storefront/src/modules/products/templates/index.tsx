import React, { Suspense } from "react"

import { HttpTypes } from "@medusajs/types"
import Breadcrumbs from "@modules/common/components/breadcrumbs"
import VariantImageGallery from "@modules/products/components/image-gallery/variant-image-gallery"
import ProductActions from "@modules/products/components/product-actions"
import ProductOnboardingCta from "@modules/products/components/product-onboarding-cta"
import ProductTabs from "@modules/products/components/product-tabs"
import RelatedProducts from "@modules/products/components/related-products"
import ProductInfo from "@modules/products/templates/product-info"
import NeedHelp from "@modules/common/components/need-help"
import SkeletonRelatedProducts from "@modules/skeletons/templates/skeleton-related-products"
import { notFound } from "next/navigation"

type ProductTemplateProps = {
  product: HttpTypes.StoreProduct
  region: HttpTypes.StoreRegion
  countryCode: string
}

const ProductTemplate: React.FC<ProductTemplateProps> = ({
  product,
  region,
  countryCode,
}) => {
  if (!product || !product.id) {
    return notFound()
  }

  const crumbs = [
    { label: "Home", href: "/" },
    { label: "Store", href: "/store" },
    ...(product.collection
      ? [
          {
            label: product.collection.title,
            href: `/collections/${product.collection.handle}`,
          },
        ]
      : []),
    { label: product.title ?? "Product" },
  ]

  return (
    <>
      <div className="content-container py-6 small:py-8" data-testid="product-container">
        <Breadcrumbs items={crumbs} className="mb-6" />
        <div className="grid grid-cols-1 small:grid-cols-12 gap-8 small:gap-0">
          <div className="small:col-span-7 small:pr-10 small:border-r border-sware-border">
            <VariantImageGallery product={product} />
          </div>
          <div className="small:col-span-5 flex flex-col gap-8">
            <ProductInfo product={product} />
            <ProductOnboardingCta />
            <ProductActions product={product} region={region} />
            <ProductTabs product={product} />
            <NeedHelp source="product" />
          </div>
        </div>
      </div>
      <section className="border-t border-sware-border mt-12" data-testid="related-products-container">
        <Suspense fallback={<SkeletonRelatedProducts />}>
          <RelatedProducts product={product} countryCode={countryCode} />
        </Suspense>
      </section>
    </>
  )
}

export default ProductTemplate
