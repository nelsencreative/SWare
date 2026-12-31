import { Metadata } from "next"

import { listHubProjects } from "@lib/data/hub"
import { getSiteOrigin, listCountryCodes, STORE_NAME } from "@lib/util/site"
import { listRegions } from "@lib/data/regions"
import HubListTemplate from "@modules/hub/templates/hub-list-template"

export async function generateMetadata(props: {
  params: Promise<{ countryCode: string }>
}): Promise<Metadata> {
  const { countryCode } = await props.params
  const [origin, regions] = await Promise.all([getSiteOrigin(), listRegions()])
  const url = `${origin}/${countryCode}/hub`

  return {
    title: `SWare Hub | ${STORE_NAME}`,
    description:
      "Kumpulan projek yang dikembangkan dan dipusatkan oleh SWare: SKey, SLand, SNode, SGent, SBot, SLyst, SWallet, dan SDeck.",
    alternates: {
      canonical: url,
      languages: Object.fromEntries(
        listCountryCodes(regions).map((code) => [
          `id-${code.toUpperCase()}`,
          `${origin}/${code}/hub`,
        ])
      ),
    },
    openGraph: {
      title: `SWare Hub | ${STORE_NAME}`,
      description:
        "Daftar projek SWare beserta status, platform, dan tautannya.",
      url,
    },
  }
}

export default async function HubPage() {
  const projects = await listHubProjects()

  return <HubListTemplate projects={projects} />
}
