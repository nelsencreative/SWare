import type { StoreHubProject } from "@lib/data/hub"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { clx } from "@modules/common/components/ui"
import {
  formatHubRelease,
  hubGoLabel,
  hubInitials,
  hubStatusLabel,
  hubStatusTone,
} from "@lib/util/hub"

const statusClass = (status: string) => {
  const tone = hubStatusTone(status)
  if (tone === "live") return "bg-sware-brand text-white border-sware-brand"
  if (tone === "progress") return "bg-sware-bg text-sware-fg border-sware-fg"
  return "bg-sware-bg text-sware-muted border-sware-border"
}

const MetaRow = ({
  label,
  value,
}: {
  label: string
  value: string | null
}) => {
  if (!value) return null
  return (
    <div className="flex flex-col gap-1 border-b border-sware-border py-3">
      <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-sware-subtle">
        {label}
      </span>
      <span className="text-small-regular text-sware-fg">{value}</span>
    </div>
  )
}

const HubDetailTemplate = ({
  project,
}: {
  project: StoreHubProject
}) => {
  const release = formatHubRelease(project)
  const goLabel = hubGoLabel(project)

  return (
    <div className="content-container py-8 small:py-10" data-testid="hub-detail-page">
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2">
        <LocalizedClientLink
          href="/hub"
          className="font-mono text-[10px] uppercase tracking-[0.18em] text-sware-muted hover:text-sware-brand"
        >
          SWare Hub
        </LocalizedClientLink>
        <span className="text-sware-subtle" aria-hidden="true">
          /
        </span>
        <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-sware-fg">
          {project.name}
        </span>
      </nav>

      <div className="grid grid-cols-1 small:grid-cols-[320px_1fr] gap-8 border-b border-sware-border pb-10">
        <div className="flex flex-col gap-4">
          <div className="sware-hatch relative aspect-square w-full overflow-hidden border border-sware-border">
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="flex h-[44%] w-[44%] items-center justify-center border border-sware-border bg-sware-bg">
                {project.icon_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={project.icon_url}
                    alt={project.name}
                    className="h-full w-full object-contain p-[12%]"
                  />
                ) : (
                  <span className="font-mono text-xl uppercase tracking-[0.08em] text-sware-muted">
                    {hubInitials(project.name)}
                  </span>
                )}
              </div>
            </div>
          </div>
          <span
            className={clx(
              "inline-flex w-fit border px-2 py-1 font-mono text-[10px] uppercase tracking-[0.14em]",
              statusClass(project.status)
            )}
            data-testid="hub-detail-status"
          >
            {hubStatusLabel(project.status)}
          </span>
        </div>

        <div className="flex min-w-0 flex-col">
          <span className="eyebrow">SWare Ecosystem</span>
          <h1 className="mt-2 text-4xl small:text-6xl font-semibold uppercase tracking-[-0.04em] text-sware-fg">
            {project.name}
          </h1>
          {project.tagline && (
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-sware-muted">
              {project.tagline}
            </p>
          )}

          <div className="mt-6 grid grid-cols-1 xsmall:grid-cols-2 gap-x-8">
            <MetaRow label="Platform" value={project.platform} />
            <MetaRow label="Rilis / Dibuat" value={release} />
            <MetaRow label="Status" value={hubStatusLabel(project.status)} />
            <MetaRow
              label="Tautan"
              value={project.link_url ? project.link_url : null}
            />
          </div>

          {project.description && (
            <div className="mt-6">
              <span className="eyebrow">Tentang</span>
              <p className="mt-2 max-w-3xl whitespace-pre-line text-small-regular leading-relaxed text-sware-fg">
                {project.description}
              </p>
            </div>
          )}

          {!!project.features.length && (
            <div className="mt-6">
              <span className="eyebrow">Fitur utama</span>
              <ul className="mt-3 grid grid-cols-1 xsmall:grid-cols-2 gap-2">
                {project.features.map((feature) => (
                  <li
                    key={feature}
                    className="flex items-start gap-2 text-small-regular text-sware-muted"
                  >
                    <span
                      className="mt-[7px] inline-block h-1.5 w-1.5 shrink-0 bg-sware-brand"
                      aria-hidden="true"
                    />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {!!project.images.length && (
        <section className="mt-10" data-testid="hub-detail-gallery">
          <div className="mb-4 flex items-end justify-between gap-4">
            <div>
              <span className="eyebrow">Preview</span>
              <h2 className="mt-1 text-2xl font-semibold uppercase tracking-[-0.03em] text-sware-fg">
                Tampilan
              </h2>
            </div>
            {project.images.length > 1 && (
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-sware-subtle">
                Geser untuk melihat {project.images.length} gambar
              </span>
            )}
          </div>
          <div
            className="flex gap-4 overflow-x-auto pb-3 scrollbar-hidden"
            data-testid="hub-detail-gallery-scroll"
          >
            {project.images.map((image) => (
              <div
                key={image.id}
                className="flex shrink-0 items-center justify-center border border-sware-border bg-sware-surface"
                style={{ height: "min(56vw, 420px)" }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={image.url}
                  alt={image.file_name}
                  style={{ height: "100%", width: "auto", objectFit: "contain" }}
                  loading="lazy"
                />
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="mt-10 flex flex-col xsmall:flex-row items-stretch xsmall:items-center justify-between gap-4 border-t border-sware-border pt-8">
        <LocalizedClientLink
          href="/hub"
          className="font-mono text-[11px] uppercase tracking-[0.16em] text-sware-muted hover:text-sware-fg"
        >
          &larr; Semua projek
        </LocalizedClientLink>
        {project.link_url ? (
          <a
            href={project.link_url}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex items-center justify-center border border-sware-brand bg-sware-brand px-6 py-3 font-mono text-[11px] uppercase tracking-[0.16em] text-white transition-colors hover:bg-sware-fg hover:border-sware-fg"
            data-testid="hub-go-button"
          >
            {goLabel}
          </a>
        ) : (
          <span
            className="inline-flex cursor-not-allowed items-center justify-center border border-sware-border bg-sware-bg px-6 py-3 font-mono text-[11px] uppercase tracking-[0.16em] text-sware-subtle"
            data-testid="hub-go-button-disabled"
          >
            {goLabel}
          </span>
        )}
      </div>
    </div>
  )
}

export default HubDetailTemplate
