import repeat from "@lib/util/repeat"
import SkeletonProductPreview from "@modules/skeletons/components/skeleton-product-preview"

const SkeletonProductGrid = ({
  numberOfProducts = 8,
}: {
  numberOfProducts?: number
}) => {
  return (
    <ul
      className="product-grid flex-1"
      data-testid="products-list-loader"
    >
      {repeat(numberOfProducts).map((index) => (
        <li key={index}>
          <div className="p-3 xsmall:p-4">
            <SkeletonProductPreview />
          </div>
        </li>
      ))}
    </ul>
  )
}

export default SkeletonProductGrid
