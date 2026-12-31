"use client"

import type { Hit } from "instantsearch.js"
import { useEffect, useRef } from "react"
import { useHits, useInstantSearch, useStats } from "react-instantsearch"

import useSearchSettled from "@lib/hooks/use-search-settled"
import { priceAttribute } from "@lib/search-client"
import { Text } from "@modules/common/components/ui"
import ProductCard from "@modules/products/components/product-card"
import Thumbnail from "@modules/products/components/thumbnail"
import SkeletonProductGrid from "@modules/skeletons/templates/skeleton-product-grid"
import SearchPagination from "./pagination"
import HitPrice, { HitPricing } from "./price"

type ProductHit = Hit<
  {
    title: string | null
    description?: string | null
    handle: string | null
    thumbnail: string | null
  } & HitPricing
>

type StoreHitsProps = {
  hitsPerPage: number
  currencyCode: string
}

const StoreHits = ({ hitsPerPage, currencyCode }: StoreHitsProps) => {
  const { items } = useHits<ProductHit>()
  const { status, error, indexUiState } = useInstantSearch()
  const { nbHits } = useStats()
  const { isSearching, hasNoResultsYet } = useSearchSettled()

  const { page, ...refinements } = indexUiState
  const currentPage = page ?? 1
  const refinementKey = JSON.stringify(refinements)

  const settled = useRef({ page: currentPage, refinementKey })

  useEffect(() => {
    if (!isSearching) {
      settled.current = { page: currentPage, refinementKey }
    }
  }, [isSearching, currentPage, refinementKey])

  const isPagingOnly =
    refinementKey === settled.current.refinementKey &&
    currentPage !== settled.current.page

  const showSkeleton = hasNoResultsYet || (isSearching && isPagingOnly)

  if (status === "error") {
    return (
      <Text
        className="py-16 text-center text-red-500"
        data-testid="products-error"
      >
        Couldn&apos;t load products
        {error?.message ? `: ${error.message}` : "."}
      </Text>
    )
  }

  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-sware-muted">
          {typeof nbHits === "number" ? `${nbHits} products` : "Products"}
        </span>
      </div>
      {showSkeleton ? (
        <SkeletonProductGrid numberOfProducts={hitsPerPage} />
      ) : !items.length ? (
        <div
          className="border border-sware-border py-16 px-6 text-center"
          data-testid="no-products"
        >
          <Text className="text-sware-fg">No products matched these filters.</Text>
          <Text className="mt-2 text-small-regular text-sware-muted">
            Clear a filter or try a different search term.
          </Text>
        </div>
      ) : (
        <ul className="product-grid" data-testid="products-list">
          {items.map((hit) =>
            hit.handle ? (
              <li key={hit.objectID}>
                <ProductCard
                  href={`/products/${hit.handle}`}
                  title={hit.title ?? ""}
                  description={hit.description ?? ""}
                  media={
                    <Thumbnail thumbnail={hit.thumbnail} size="full" />
                  }
                  badge={
                    hit[priceAttribute("on_sale", currencyCode)] === true ? (
                      <span className="bg-sware-brand px-2 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-white">
                        Sale
                      </span>
                    ) : undefined
                  }
                  price={<HitPrice hit={hit} currencyCode={currencyCode} />}
                />
              </li>
            ) : null
          )}
        </ul>
      )}
      <SearchPagination />
    </>
  )
}

export default StoreHits
