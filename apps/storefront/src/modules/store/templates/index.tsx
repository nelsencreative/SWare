"use client"

import type { SearchClient } from "instantsearch.js"
import { useState } from "react"
import { Configure, InstantSearch } from "react-instantsearch"

import { clx } from "@modules/common/components/ui"
import { PRODUCT_INDEX_NAME, searchClient } from "@lib/search-client"
import StoreHits from "@modules/store/components/store-hits"
import StoreRefinements from "@modules/store/components/store-refinements"
import StoreSearchBox from "@modules/store/components/store-search-box"

const PRODUCT_LIMIT = 12

const StoreTemplate = ({ currencyCode }: { currencyCode: string }) => {
  const [filtersOpen, setFiltersOpen] = useState(false)

  return (
    <div className="content-container py-8 small:py-10" data-testid="category-container">
      <header className="flex flex-col xsmall:flex-row xsmall:items-end justify-between gap-4 border-b border-sware-border pb-6 mb-8">
        <div>
          <span className="eyebrow">Catalogue</span>
          <h1
            className="mt-2 text-4xl small:text-5xl font-semibold uppercase tracking-[-0.04em] text-sware-fg"
            data-testid="store-page-title"
          >
            All products
          </h1>
        </div>
        <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-sware-subtle">
          SWare / Store
        </span>
      </header>

      <InstantSearch
        indexName={PRODUCT_INDEX_NAME}
        searchClient={searchClient as unknown as SearchClient}
        routing
        future={{ preserveSharedStateOnUnmount: true }}
      >
        <Configure hitsPerPage={PRODUCT_LIMIT} />

        <div className="flex flex-col small:flex-row small:items-start">
          <div
            className={clx(
              "fixed inset-y-0 left-0 z-[70] w-[min(320px,88vw)] overflow-y-auto scrollbar-hidden bg-sware-bg border-r border-sware-border p-5 transition-transform duration-200 ease-out small:relative small:inset-y-auto small:z-auto small:w-[260px] small:shrink-0 small:self-stretch small:p-0 small:border-r small:border-t-0 small:overflow-visible small:translate-x-0",
              filtersOpen ? "translate-x-0" : "-translate-x-full"
            )}
            data-testid="store-filters"
          >
            <div className="flex items-center justify-between mb-5 small:hidden">
              <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-sware-fg">
                Filters
              </span>
              <button
                type="button"
                onClick={() => setFiltersOpen(false)}
                className="font-mono text-[10px] uppercase tracking-[0.16em] text-sware-muted hover:text-sware-brand"
              >
                Close
              </button>
            </div>
            <StoreRefinements currencyCode={currencyCode} />
          </div>

          {filtersOpen && (
            <button
              type="button"
              aria-label="Close filters"
              tabIndex={-1}
              onClick={() => setFiltersOpen(false)}
              className="fixed inset-0 z-[65] bg-sware-strong/50 small:hidden"
            />
          )}

          <div className="w-full min-w-0 small:pl-8">
            <div className="mb-5 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setFiltersOpen(true)}
                aria-expanded={filtersOpen}
                className="small:hidden shrink-0 h-10 px-4 border border-sware-border bg-sware-bg font-mono text-[11px] uppercase tracking-[0.14em] text-sware-fg hover:border-sware-brand hover:text-sware-brand transition-colors"
                data-testid="open-filters-button"
              >
                Filters
              </button>
              <div className="min-w-0 flex-1">
                <StoreSearchBox />
              </div>
            </div>
            <StoreHits
              hitsPerPage={PRODUCT_LIMIT}
              currencyCode={currencyCode}
            />
          </div>
        </div>
      </InstantSearch>
    </div>
  )
}

export default StoreTemplate
