import { notFound } from "next/navigation"
import { Suspense } from "react"

import { OptionValueIds } from "@lib/util/product-option-filters"
import { HttpTypes } from "@medusajs/types"
import Breadcrumbs from "@modules/common/components/breadcrumbs"
import InteractiveLink from "@modules/common/components/interactive-link"
import SkeletonProductGrid from "@modules/skeletons/templates/skeleton-product-grid"
import RefinementList from "@modules/store/components/refinement-list"
import { SortOptions } from "@modules/store/components/refinement-list/sort-products"
import PaginatedProducts from "@modules/store/templates/paginated-products"

export default function CategoryTemplate({
  category,
  sortBy,
  page,
  countryCode,
  optionValueIds,
}: {
  category: HttpTypes.StoreProductCategory
  sortBy?: SortOptions
  page?: string
  countryCode: string
  optionValueIds?: OptionValueIds
}) {
  const pageNumber = page ? parseInt(page) : 1
  const sort = sortBy || "created_at"

  if (!category || !countryCode) notFound()

  const parents = [] as HttpTypes.StoreProductCategory[]

  const getParents = (category: HttpTypes.StoreProductCategory) => {
    if (category.parent_category) {
      parents.unshift(category.parent_category)
      getParents(category.parent_category)
    }
  }

  getParents(category)

  const crumbs = [
    { label: "Home", href: "/" },
    { label: "Store", href: "/store" },
    ...parents.map((parent) => ({
      label: parent.name,
      href: `/categories/${parent.handle}`,
    })),
    { label: category.name },
  ]

  return (
    <div className="content-container py-8 small:py-10" data-testid="category-container">
      <Breadcrumbs items={crumbs} className="mb-6" />
      <header className="border-b border-sware-border pb-6 mb-8">
        <span className="eyebrow">Category</span>
        <h1
          className="mt-2 text-4xl small:text-5xl font-semibold uppercase tracking-[-0.04em] text-sware-fg"
          data-testid="category-page-title"
        >
          {category.name}
        </h1>
        {category.description && (
          <p className="mt-4 max-w-2xl text-base-regular text-sware-muted">
            {category.description}
          </p>
        )}
        {category.category_children && category.category_children.length > 0 && (
          <div className="mt-5">
            <ul className="flex flex-wrap gap-2">
              {category.category_children.map((c) => (
                <li key={c.id}>
                  <InteractiveLink href={`/categories/${c.handle}`}>
                    {c.name}
                  </InteractiveLink>
                </li>
              ))}
            </ul>
          </div>
        )}
      </header>

      <div className="flex flex-col small:flex-row small:items-stretch gap-8 small:gap-0">
        <RefinementList
          sortBy={sort}
          data-testid="sort-by-container"
          hideOptionsPicker
        />
        <div className="w-full min-w-0 small:pl-8">
          <Suspense
            fallback={
              <SkeletonProductGrid
                numberOfProducts={category.products?.length ?? 8}
              />
            }
          >
            <PaginatedProducts
              sortBy={sort}
              page={pageNumber}
              categoryId={category.id}
              countryCode={countryCode}
              optionValueIds={optionValueIds}
            />
          </Suspense>
        </div>
      </div>
    </div>
  )
}
