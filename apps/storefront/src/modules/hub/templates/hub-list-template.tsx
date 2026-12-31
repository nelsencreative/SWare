import LocalizedClientLink from "@modules/common/components/localized-client-link"
import type { StoreHubProject } from "@lib/data/hub"
import HubProjectCard from "@modules/hub/components/hub-project-card"

const HubListTemplate = ({
  projects,
}: {
  projects: StoreHubProject[]
}) => {
  return (
    <div
      className="content-container py-8 small:py-10"
      data-testid="hub-page"
    >
      <header className="flex flex-col xsmall:flex-row xsmall:items-end justify-between gap-4 border-b border-sware-border pb-6 mb-8">
        <div>
          <span className="eyebrow">Ecosystem</span>
          <h1 className="mt-2 text-4xl small:text-5xl font-semibold uppercase tracking-[-0.04em] text-sware-fg">
            SWare Hub
          </h1>
          <p className="mt-3 max-w-2xl text-small-regular leading-relaxed text-sware-muted">
            Kumpulan projek yang dikembangkan dan dipusatkan oleh SWare. Setiap
            projek dibangun untuk menyelesaikan satu masalah nyata, dari gateway
            AI sampai konektor server.
          </p>
        </div>
        <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-sware-subtle">
          SWare / {projects.length} projects
        </span>
      </header>

      {projects.length === 0 ? (
        <div
          className="border border-sware-border px-6 py-16 text-center"
          data-testid="hub-empty"
        >
          <span className="eyebrow">No projects yet</span>
          <p className="mt-3 text-small-regular text-sware-muted">
            Daftar projek SWare Hub akan tampil di sini.
          </p>
          <div className="mt-6">
            <LocalizedClientLink
              href="/store"
              className="font-mono text-[11px] uppercase tracking-[0.16em] text-sware-fg hover:text-sware-brand"
            >
              Back to store
            </LocalizedClientLink>
          </div>
        </div>
      ) : (
        <ul className="product-grid" data-testid="hub-projects-list">
          {projects.map((project) => (
            <li key={project.id}>
              <HubProjectCard project={project} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default HubListTemplate
