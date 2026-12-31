import { CSSProperties, ReactNode } from "react"
import { clx } from "@modules/common/components/ui"

type MarqueeProps = {
  children: ReactNode
  ariaLabel: string
  duration?: string
  className?: string
  groupClassName?: string
}

const Marquee = ({
  children,
  ariaLabel,
  duration = "45s",
  className,
  groupClassName,
}: MarqueeProps) => {
  const style = {
    "--marquee-duration": duration,
  } as CSSProperties

  return (
    <div
      className={clx("sware-marquee w-full overflow-hidden", className)}
      role="region"
      aria-label={ariaLabel}
    >
      <div className="sware-marquee-track flex w-max" style={style}>
        <div
          className={clx(
            "sware-marquee-group flex shrink-0 items-stretch gap-4 pr-4",
            groupClassName
          )}
        >
          {children}
        </div>
        <div
          className={clx(
            "sware-marquee-group flex shrink-0 items-stretch gap-4 pr-4",
            groupClassName
          )}
          data-marquee-duplicate="true"
          aria-hidden="true"
        >
          {children}
        </div>
      </div>
    </div>
  )
}

export default Marquee
