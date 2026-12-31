import { HttpTypes } from "@medusajs/types"
import Image from "next/image"
import ImagePlaceholder from "@modules/common/components/image-placeholder"

type ImageGalleryProps = {
  images: HttpTypes.StoreProductImage[]
}

const ImageGallery = ({ images }: ImageGalleryProps) => {
  if (!images.length) {
    return (
      <div className="flex items-start relative">
        <div className="flex flex-col flex-1 gap-4">
          <ImagePlaceholder
            label="Image"
            className="aspect-square w-full"
            data-testid="product-gallery-placeholder"
          />
        </div>
      </div>
    )
  }

  return (
    <div className="flex items-start relative">
      <div className="flex flex-col flex-1 gap-4">
        {images.map((image, index) => {
          return (
            <div
              key={image.id}
              className="relative aspect-square w-full overflow-hidden bg-sware-surface border border-sware-border"
              id={image.id}
            >
              {!!image.url && (
                <Image
                  src={image.url}
                  priority={index <= 2}
                  className="absolute inset-0 h-full w-full object-cover"
                  alt={`Product image ${index + 1}`}
                  fill
                  sizes="(max-width: 576px) 100vw, (max-width: 1024px) 60vw, 800px"
                />
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default ImageGallery
