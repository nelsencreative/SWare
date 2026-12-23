import { Metadata } from "next"

import { listCategories } from "@lib/data/categories"
import { listCollections } from "@lib/data/collections"
import { getRegion, listRegions } from "@lib/data/regions"
import { toJsonLd } from "@lib/util/product-structured-data"
import { getSiteOrigin, listCountryCodes, STORE_NAME } from "@lib/util/site"
import { buildRegionsReturnPolicies } from "@lib/util/store-policies"
import CategoryGrid from "@modules/home/components/category-grid"
import FeaturedProducts from "@modules/home/components/featured-products"
import Hero from "@modules/home/components/hero"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

export const dynamic = "force-static"
export const revalidate = 60

export async function generateMetadata(props: {
  params: Promise<{ countryCode: string }>
}): Promise<Metadata> {
  const { countryCode } = await props.params
  const [origin, regions] = await Promise.all([getSiteOrigin(), listRegions()])

  return {
    title: "SWare — Storefront",
    description:
      "Browse the SWare product catalogue across categories and collections, with live pricing, variants, and stock.",
    alternates: {
      canonical: `${origin}/${countryCode}`,
      languages: {
        ...Object.fromEntries(
          listCountryCodes(regions).map((code) => [
            `en-${code.toUpperCase()}`,
            `${origin}/${code}`,
          ])
        ),
        "x-default": origin,
      },
    },
  }
}

export default async function Home(props: {
  params: Promise<{ countryCode: string }>
}) {
  const params = await props.params

  const { countryCode } = params

  const region = await getRegion(countryCode)

  const [{ collections }, categories] = await Promise.all([
    listCollections({ fields: "id, handle, title" }),
    listCategories({
      fields: "id,name,handle,description,parent_category_id",
    }),
  ])

  if (!collections || !region) {
    return null
  }

  const [origin, regions] = await Promise.all([getSiteOrigin(), listRegions()])
  const homeUrl = `${origin}/${countryCode}`
  const returnPolicies = buildRegionsReturnPolicies(regions)
  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: STORE_NAME,
      url: origin,
      ...(returnPolicies.length
        ? { hasMerchantReturnPolicy: returnPolicies }
        : {}),
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: STORE_NAME,
      url: homeUrl,
      potentialAction: {
        "@type": "SearchAction",
        target: {
          "@type": "EntryPoint",
          urlTemplate: `${homeUrl}/search?q={search_term_string}`,
        },
        "query-input": "required name=search_term_string",
      },
    },
  ]

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: toJsonLd(structuredData) }}
      />
      <Hero categories={categories ?? []} countryCode={countryCode} />
      <CategoryGrid categories={categories ?? []} />
      <ul className="flex flex-col">
        <FeaturedProducts collections={collections} region={region} />
      </ul>

      <section className="border-t border-b border-sware-border" aria-label="Store information">
        <div className="content-container grid grid-cols-1 small:grid-cols-3 border-l border-sware-border">
          <LocalizedClientLink
            href="/shipping"
            className="group flex flex-col gap-2 p-6 border-r border-b last:border-b-0 small:border-b-0 border-sware-border hover:bg-sware-surface transition-colors"
          >
            <span className="eyebrow">01 / Delivery</span>
            <span className="text-lg font-semibold tracking-tight text-sware-fg group-hover:text-sware-brand transition-colors">
              Shipping information
            </span>
            <span className="text-small-regular text-sware-muted">
              Shipping options and rates are read from your store region.
            </span>
          </LocalizedClientLink>
          <LocalizedClientLink
            href="/returns"
            className="group flex flex-col gap-2 p-6 border-r border-b last:border-b-0 small:border-b-0 border-sware-border hover:bg-sware-surface transition-colors"
          >
            <span className="eyebrow">02 / Returns</span>
            <span className="text-lg font-semibold tracking-tight text-sware-fg group-hover:text-sware-brand transition-colors">
              Return policy
            </span>
            <span className="text-small-regular text-sware-muted">
              Return windows and terms come from the configured store policy data.
            </span>
          </LocalizedClientLink>
          <LocalizedClientLink
            href="/store"
            className="group flex flex-col gap-2 p-6 border-r border-sware-border hover:bg-sware-surface transition-colors"
          >
            <span className="eyebrow">03 / Catalogue</span>
            <span className="text-lg font-semibold tracking-tight text-sware-fg group-hover:text-sware-brand transition-colors">
              Browse all products
            </span>
            <span className="text-small-regular text-sware-muted">
              Filter the full catalogue by category, option, price, and availability.
            </span>
          </LocalizedClientLink>
        </div>
      </section>
    </>
  )
}
