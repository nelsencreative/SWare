import { Metadata } from "next"

import { listTestimonials } from "@lib/data/feedback"
import { getSiteOrigin, STORE_NAME } from "@lib/util/site"
import TestimonialsTemplate from "@modules/testimonials/templates/testimonials-template"

export const dynamic = "force-dynamic"

export async function generateMetadata(): Promise<Metadata> {
  const origin = await getSiteOrigin()
  return {
    title: `Testimoni | ${STORE_NAME}`,
    description:
      "Daftar testimoni customer SWare setelah pesanan selesai.",
    alternates: { canonical: `${origin}/testimoni` },
    openGraph: {
      title: `Testimoni | ${STORE_NAME}`,
      description: "Pengalaman nyata customer SWare.",
      url: `${origin}/testimoni`,
    },
  }
}

export default async function TestimoniPage() {
  const testimonials = await listTestimonials()

  return <TestimonialsTemplate testimonials={testimonials} />
}
