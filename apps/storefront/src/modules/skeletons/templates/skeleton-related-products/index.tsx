import repeat from "@lib/util/repeat"
import SkeletonProductPreview from "@modules/skeletons/components/skeleton-product-preview"

const SkeletonRelatedProducts = () => {
  return (
    <div className="content-container py-10 small:py-14">
      <div className="flex flex-col gap-3 mb-6">
        <div className="w-20 h-3 animate-pulse bg-sware-surface" />
        <div className="w-64 h-8 animate-pulse bg-sware-surface" />
      </div>
      <ul className="product-grid">
        {repeat(4).map((index) => (
          <li key={index}>
            <div className="p-3 xsmall:p-4">
              <SkeletonProductPreview />
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default SkeletonRelatedProducts
