import { clx } from "@modules/common/components/ui"

type ImagePlaceholderProps = {
  label?: string
  className?: string
  labelClassName?: string
  bordered?: boolean
  "data-testid"?: string
}

const ImagePlaceholder = ({
  label = "Image",
  className,
  labelClassName,
  bordered = true,
  "data-testid": dataTestId,
}: ImagePlaceholderProps) => {
  return (
    <div
      className={clx(
        "sware-hatch relative flex h-full w-full items-center justify-center overflow-hidden",
        bordered && "border border-sware-border",
        className
      )}
      data-testid={dataTestId}
    >
      <span
        className={clx(
          "select-none font-mono text-[10px] uppercase tracking-[0.22em] text-sware-muted",
          labelClassName
        )}
      >
        {label}
      </span>
    </div>
  )
}

export default ImagePlaceholder
