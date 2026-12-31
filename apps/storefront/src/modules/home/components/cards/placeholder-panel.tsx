import ImagePlaceholder from "@modules/common/components/image-placeholder"

const PlaceholderPanel = () => {
  return (
    <div
      className="flex h-40 w-60 shrink-0 items-center justify-center border border-sware-border bg-sware-raised p-3 small:h-48 small:w-80"
      data-testid="hero-placeholder-panel"
    >
      <ImagePlaceholder
        label="Image"
        className="h-full w-full border-sware-border"
        data-testid="hero-placeholder-image"
      />
    </div>
  )
}

export default PlaceholderPanel
