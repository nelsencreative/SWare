import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { clx } from "@modules/common/components/ui"
import type { StoreHubProject } from "@lib/data/hub"
import {
  formatHubRelease,
  hubInitials,
  hubStatusLabel,
  hubStatusTone,
} from "@lib/util/hub"

const toneClass = (status: string) => {
  const tone = hubStatusTone(status)
  if (tone === "live") {
    return "border-sware-brand bg-sware-brand text-white"
  }
  if (tone === "progress") {
    return "border-sware-fg bg-sware-bg text-sware-fg"
  }
  return "border-sware-border bg-sware-bg text-sware-muted"
}

const HubProjectCard = ({ project }: { project: StoreHubProject }) => {
  const release = formatHubRelease(project)

  return (
    <LocalizedClientLink
      href={`/hub/${project.slug}`}
      className="group flex h-full flex-col border border-sware-border bg-sware-bg transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sware-brand"
      data-testid="hub-project-card"
    >
      <div className="sware-hatch relative aspect-square w-full overflow-hidden border-b border-sware-border">
        <span
          className={clx(
            "absolute right-2 top-2 z-10 border px-2 py-1 font-mono text-[9px] uppercase tracking-[0.14em]",
            toneClass(project.status)
          )}
          data-testid="hub-project-status"
        >
          {hubStatusLabel(project.status)}
        </span>
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="flex h-[44%] w-[44%] items-center justify-center border border-sware-border bg-sware-bg transition-colors duration-150 group-hover:border-sware-brand">
            {project.icon_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={project.icon_url}
                alt={project.name}
                className="h-full w-full object-contain p-[12%]"
                loading="lazy"
              />
            ) : (
              <span className="font-mono text-lg uppercase tracking-[0.08em] text-sware-muted">
                {hubInitials(project.name)}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between gap-2 p-3 xsmall:p-4">
        <div className="flex flex-col gap-1">
          <h3
            className="text-sm font-medium leading-snug tracking-tight text-sware-fg transition-colors group-hover:text-sware-brand"
            data-testid="hub-project-name"
          >
            {project.name}
          </h3>
          {project.tagline && (
            <p className="text-xs leading-relaxed text-sware-muted line-clamp-2">
              {project.tagline}
            </p>
          )}
        </div>
        <div
          className={clx(
            "flex flex-wrap items-center justify-between gap-2 border-t border-sware-border pt-2 font-mono text-[10px] uppercase tracking-[0.14em]",
            "text-sware-subtle"
          )}
        >
          <span>{project.platform || "SWare"}</span>
          <span data-testid="hub-project-release">{release || "TBA"}</span>
        </div>
      </div>
    </LocalizedClientLink>
  )
}

export default HubProjectCard
