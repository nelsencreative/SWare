import { clx } from "@modules/common/components/ui"
import Image from "next/image"
import React from "react"

import ImagePlaceholder from "@modules/common/components/image-placeholder"

type ThumbnailProps = {
  thumbnail?: string | null
  images?: { url?: string }[] | null
  size?: "small" | "medium" | "large" | "full" | "square"
  isFeatured?: boolean
  className?: string
  alt?: string
  "data-testid"?: string
}

const Thumbnail: React.FC<ThumbnailProps> = ({
  thumbnail,
  images,
  size = "small",
  isFeatured: _isFeatured,
  className,
  alt = "",
  "data-testid": dataTestid,
}) => {
  const initialImage = thumbnail || images?.[0]?.url

  return (
    <div
      className={clx(
        "relative w-full aspect-square overflow-hidden bg-sware-surface border border-sware-border rounded-none transition-colors duration-150 group-hover:border-sware-brand",
        className,
        {
          "w-[180px]": size === "small",
          "w-[290px]": size === "medium",
          "w-[440px]": size === "large",
          "w-full": size === "full" || size === "square",
        }
      )}
      data-testid={dataTestid}
    >
      <ImageOrPlaceholder image={initialImage} alt={alt} />
    </div>
  )
}

const ImageOrPlaceholder = ({
  image,
  alt,
}: Pick<ThumbnailProps, "alt"> & { image?: string }) => {
  return image ? (
    <Image
      src={image}
      alt={alt ?? ""}
      className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.02]"
      draggable={false}
      quality={70}
      sizes="(max-width: 576px) 50vw, (max-width: 768px) 33vw, 400px"
      fill
    />
  ) : (
    <ImagePlaceholder
      label="Image"
      bordered={false}
      className="absolute inset-0"
      data-testid="product-thumbnail-placeholder"
    />
  )
}

export default Thumbnail
