"use client"

import clsx from "clsx"
import { useRefinementList } from "react-instantsearch"

type RefinementGroupProps = {
  attribute: string
  title: string
}

const RefinementGroup = ({
  attribute,
  title,
  padded,
}: RefinementGroupProps & { padded?: boolean }) => {
  const { items, refine } = useRefinementList({
    attribute,
    limit: 20,
    sortBy: ["count:desc", "name:asc"],
  })

  if (!items.length) {
    return null
  }

  return (
    <div className="flex flex-col gap-y-3">
      <span className={clsx("filter-label", padded && "px-5 small:px-0")}>
        {title}
      </span>
      <ul className="flex flex-col">
        {items.map((item) => (
          <li key={item.value} className="border-b border-sware-border last:border-b-0">
            <label
              className={clsx(
                "flex cursor-pointer items-start gap-x-2 py-2",
                padded && "px-5 small:px-0"
              )}
            >
              <input
                type="checkbox"
                checked={item.isRefined}
                onChange={() => refine(item.value)}
                className="mt-1 shrink-0 accent-sware-brand"
                data-testid={`refinement-${attribute}`}
              />
              <span
                className={clsx(
                  "text-small-regular min-w-0 flex-1 break-words",
                  {
                    "text-sware-brand": item.isRefined,
                    "text-sware-muted": !item.isRefined,
                  }
                )}
              >
                {item.label}
              </span>
              <span className="text-small-regular shrink-0 text-sware-subtle">
                ({item.count})
              </span>
            </label>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default RefinementGroup
