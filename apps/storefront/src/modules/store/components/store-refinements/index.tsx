"use client"

import { useSortBy } from "react-instantsearch"

import FilterRadioGroup from "@modules/common/components/filter-radio-group"
import {
  CATEGORY_ATTRIBUTE,
  LABELS_ATTRIBUTE,
  getSortOptions,
} from "./attributes"
import CurrentRefinements from "./current-refinements"
import OnSaleToggle from "./on-sale-toggle"
import OptionRefinements from "./option-refinements"
import PriceRange from "./price-range"
import RefinementGroup from "./refinement-group"

const SortProducts = ({
  currencyCode,
  padded,
}: {
  currencyCode: string
  padded?: boolean
}) => {
  const items = getSortOptions(currencyCode)
  const { currentRefinement, refine } = useSortBy({ items })

  return (
    <FilterRadioGroup
      title="Sort by"
      items={items}
      value={currentRefinement}
      handleChange={refine}
      padded={padded}
      data-testid="sort-by-container"
    />
  )
}

const StoreRefinements = ({ currencyCode }: { currencyCode: string }) => {
  return (
    <div
      className="flex flex-col gap-7 py-1 -mx-5 small:mx-0"
      data-testid="store-refinements"
    >
      <SortProducts currencyCode={currencyCode} padded />
      <CurrentRefinements currencyCode={currencyCode} padded />
      <OptionRefinements padded />
      <PriceRange currencyCode={currencyCode} padded />
      <OnSaleToggle currencyCode={currencyCode} padded />
      <RefinementGroup attribute={CATEGORY_ATTRIBUTE} title="Category" padded />
      <RefinementGroup attribute={LABELS_ATTRIBUTE} title="Labels" padded />
    </div>
  )
}

export default StoreRefinements
