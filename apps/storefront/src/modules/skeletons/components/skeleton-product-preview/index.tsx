const SkeletonProductPreview = () => {
  return (
    <div className="animate-pulse">
      <div className="aspect-square w-full bg-sware-surface border border-sware-border" />
      <div className="flex justify-between text-base-regular mt-3 gap-4">
        <div className="w-2/5 h-4 bg-sware-surface" />
        <div className="w-1/5 h-4 bg-sware-surface" />
      </div>
    </div>
  )
}

export default SkeletonProductPreview
