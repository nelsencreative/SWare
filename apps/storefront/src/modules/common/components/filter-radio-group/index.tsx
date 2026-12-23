import { clx } from "@modules/common/components/ui"

type FilterRadioGroupProps = {
  title: string
  items: {
    value: string
    label: string
  }[]
  value: string
  handleChange: (value: string) => void
  padded?: boolean
  "data-testid"?: string
}

const FilterRadioGroup = ({
  title,
  items,
  value,
  handleChange,
  padded,
  "data-testid": dataTestId,
}: FilterRadioGroupProps) => {
  return (
    <div className="flex flex-col gap-y-3">
      <span className={clx("filter-label", padded && "px-5 small:px-0")}>
        {title}
      </span>
      <div
        className="flex flex-col"
        role="radiogroup"
        aria-label={title}
        data-testid={dataTestId}
      >
        {items?.map((i) => {
          const active = i.value === value
          return (
            <label
              key={i.value}
              htmlFor={`sort-${i.value}`}
              className={clx(
                "flex items-center gap-2 py-2 cursor-pointer text-small-regular border-b border-sware-border transition-colors",
                padded && "px-5 small:px-0",
                active
                  ? "text-sware-brand"
                  : "text-sware-muted hover:text-sware-fg"
              )}
              data-testid="radio-label"
              data-active={active}
            >
              <input
                type="radio"
                id={`sort-${i.value}`}
                name="sort"
                value={i.value}
                checked={active}
                onChange={() => handleChange(i.value)}
                className="peer sr-only"
              />
              <span
                className={clx(
                  "inline-block h-2.5 w-2.5 border shrink-0",
                  active
                    ? "bg-sware-brand border-sware-brand"
                    : "border-sware-border"
                )}
                aria-hidden="true"
              />
              <span>{i.label}</span>
            </label>
          )
        })}
      </div>
    </div>
  )
}

export default FilterRadioGroup
