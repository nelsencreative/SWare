import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { clx } from "@modules/common/components/ui"

const SectionHeading = ({
  eyebrow,
  title,
  emphasis,
  description,
  actionLabel,
  actionHref,
  className,
}: {
  eyebrow?: string
  title: string
  emphasis?: string
  description?: string
  actionLabel?: string
  actionHref?: string
  className?: string
}) => {
  return (
    <div
      className={clx(
        "flex flex-col small:flex-row small:items-end justify-between gap-4 border-b border-sware-border pb-4 mb-6",
        className
      )}
    >
      <div className="flex flex-col gap-2">
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h2 className="text-2xl small:text-3xl font-semibold tracking-tight leading-none text-sware-fg">
          {title}
          {emphasis && (
            <>
              {" "}
              <span className="font-serif italic font-normal text-sware-brand">
                {emphasis}
              </span>
            </>
          )}
        </h2>
        {description && (
          <p className="text-small-regular text-sware-muted max-w-xl">
            {description}
          </p>
        )}
      </div>
      {actionLabel && actionHref && (
        <LocalizedClientLink
          href={actionHref}
          className="shrink-0 font-mono text-[10px] uppercase tracking-[0.16em] text-sware-fg hover:text-sware-brand transition-colors border-b border-sware-border hover:border-sware-brand pb-1"
        >
          {actionLabel} &rarr;
        </LocalizedClientLink>
      )}
    </div>
  )
}

export default SectionHeading
