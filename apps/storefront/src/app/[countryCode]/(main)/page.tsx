import { Metadata } from "next"

import { listCategories } from "@lib/data/categories"
import { listTestimonialPreviews } from "@lib/data/feedback"
import { listProducts } from "@lib/data/products"
import { getRegion, listRegions } from "@lib/data/regions"
import { toJsonLd } from "@lib/util/product-structured-data"
import { getSiteOrigin, listCountryCodes, STORE_NAME } from "@lib/util/site"
import { buildRegionsReturnPolicies } from "@lib/util/store-policies"
import { HttpTypes } from "@medusajs/types"
import AboutSection from "@modules/home/components/about-section"
import BenefitsSection from "@modules/home/components/benefits-section"
import ClosingCtaSection from "@modules/home/components/closing-cta-section"
import FaqSection from "@modules/home/components/faq-section"
import FeaturesSection from "@modules/home/components/features-section"
import Hero from "@modules/home/components/hero"
import HomeProducts from "@modules/home/components/home-products"
import ServiceTypesSection from "@modules/home/components/service-types-section"
import TestimonialsSection from "@modules/home/components/testimonials-section"

export const dynamic = "force-static"
export const revalidate = 60

export async function generateMetadata(props: {
  params: Promise<{ countryCode: string }>
}): Promise<Metadata> {
  const { countryCode } = await props.params
  const [origin, regions] = await Promise.all([getSiteOrigin(), listRegions()])

  return {
    title: "SWare — One place, everything is there.",
    description:
      "SWare adalah platform e-commerce digital dari Nelsen Creative untuk layanan server, source code bot, dan solusi API digital dalam satu tempat.",
    alternates: {
      canonical: `${origin}/${countryCode}`,
      languages: {
        ...Object.fromEntries(
          listCountryCodes(regions).map((code) => [
            `id-${code.toUpperCase()}`,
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

  const [{ response }, categories, testimonialPreviews] = await Promise.all([
    listProducts({
      countryCode,
      queryParams: { limit: 12 },
    }),
    listCategories({
      fields:
        "id,name,handle,description,parent_category_id,*products",
    }),
    listTestimonialPreviews(8),
  ])

  if (!region) {
    return null
  }

  const products = response.products ?? []
  const categoryByProductId = new Map<
    string,
    HttpTypes.StoreProductCategory
  >()

  for (const category of categories ?? []) {
    const categoryProducts = (
      category as HttpTypes.StoreProductCategory & {
        products?: Array<{ id?: string | null } | null> | null
      }
    ).products

    for (const product of categoryProducts ?? []) {
      if (product?.id && !categoryByProductId.has(product.id)) {
        categoryByProductId.set(product.id, category)
      }
    }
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
      <Hero categories={categories ?? []} />
      <AboutSection />
      <HomeProducts
        products={products}
        categoryByProductId={categoryByProductId}
      />
      <FeaturesSection />
      <ServiceTypesSection />
      <BenefitsSection />
      <FaqSection />
      <TestimonialsSection previews={testimonialPreviews} />
      <ClosingCtaSection />
    </>
  )
}
