import { Metadata } from "next"
import { notFound } from "next/navigation"

import { retrieveHubProject } from "@lib/data/hub"
import { getSiteOrigin, STORE_NAME } from "@lib/util/site"
import HubDetailTemplate from "@modules/hub/templates/hub-detail-template"
import { toJsonLd } from "@lib/util/product-structured-data"

type Props = {
  params: Promise<{ countryCode: string; handle: string }>
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params
  const project = await retrieveHubProject(params.handle)

  if (!project) {
    return { title: `SWare Hub | ${STORE_NAME}` }
  }

  const origin = await getSiteOrigin()
  const url = `${origin}/${params.countryCode}/hub/${project.slug}`
  const description = project.tagline || project.description || project.name

  return {
    title: `${project.name} | SWare Hub`,
    description,
    alternates: { canonical: url },
    openGraph: {
      title: `${project.name} | SWare Hub`,
      description,
      url,
      ...(project.icon_url ? { images: [project.icon_url] } : {}),
    },
  }
}

export default async function HubProjectPage(props: Props) {
  const params = await props.params
  const project = await retrieveHubProject(params.handle)

  if (!project) {
    notFound()
  }

  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: project.name,
      applicationCategory: project.platform || "SoftwareApplication",
      operatingSystem: project.platform || "Any",
      description: project.description || project.tagline,
      ...(project.link_url ? { url: project.link_url } : {}),
    },
  ]

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: toJsonLd(structuredData) }}
      />
      <HubDetailTemplate project={project} />
    </>
  )
}
