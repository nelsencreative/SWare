import { Metadata } from "next"
import { notFound } from "next/navigation"

import { listProducts } from "@lib/data/products"
import { getRegion } from "@lib/data/regions"
import Breadcrumbs from "@modules/common/components/breadcrumbs"
import ProductPreview from "@modules/products/components/product-preview"
import SearchForm from "@modules/search/components/search-form"

const RESULT_LIMIT = 24

type Props = {
  params: Promise<{ countryCode: string }>
  searchParams: Promise<{ q?: string | string[] }>
}

const getQuery = (q?: string | string[]) =>
  (Array.isArray(q) ? q[0] : q)?.trim().slice(0, 200) ?? ""

export async function generateMetadata(props: Props): Promise<Metadata> {
  const query = getQuery((await props.searchParams).q)
  return {
    title: query ? `Search results for "${query}"` : "Search",
    robots: { index: false, follow: true },
  }
}

export default async function SearchPage(props: Props) {
  const { countryCode } = await props.params
  const query = getQuery((await props.searchParams).q)

  const region = await getRegion(countryCode)
  if (!region) {
    notFound()
  }

  const { response } = query
    ? await listProducts({
        countryCode,
        queryParams: { q: query, limit: RESULT_LIMIT },
      })
    : { response: { products: [], count: 0 } }

  return (
    <div className="content-container py-8 small:py-10" data-testid="search-container">
      <Breadcrumbs
        items={[{ label: "Home", href: "/" }, { label: "Search" }]}
        className="mb-6"
      />
      <header className="border-b border-sware-border pb-6 mb-8">
        <span className="eyebrow">Search</span>
        <h1 className="mt-2 text-4xl small:text-5xl font-semibold uppercase tracking-[-0.04em] text-sware-fg">
          {query ? `Results for “${query}”` : "Search the catalogue"}
        </h1>
      </header>
      <SearchForm
        countryCode={countryCode}
        defaultValue={query}
        className="mb-8 max-w-xl"
      />
      {query && (
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-sware-muted mb-4">
          {response.count} {response.count === 1 ? "product" : "products"} found
        </p>
      )}
      {query && response.products.length === 0 ? (
        <div className="border border-sware-border p-8 max-w-xl">
          <p className="text-sware-fg">No products match your search.</p>
          <p className="mt-2 text-small-regular text-sware-muted">
            Try a different keyword or browse the full catalogue.
          </p>
        </div>
      ) : response.products.length > 0 ? (
        <ul className="product-grid" data-testid="search-results">
          {response.products.map((product) => (
            <li key={product.id}>
              <ProductPreview product={product} region={region} />
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
