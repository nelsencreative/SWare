"use client"

import { useState } from "react"

const StoreLogo = () => {
  const [failed, setFailed] = useState<{ light?: boolean; dark?: boolean }>({})

  const imageClass =
    "h-6 w-6 shrink-0 object-contain small:h-8 small:w-8"

  return (
    <>
      {/* Theme is resolved by the .dark class on <html>, so no extra theme state. */}
      {!failed.light && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src="/logo-black.png"
          alt=""
          aria-hidden="true"
          className={`${imageClass} dark:hidden`}
          onError={() => setFailed((prev) => ({ ...prev, light: true }))}
        />
      )}
      {!failed.dark && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src="/logo-white.png"
          alt=""
          aria-hidden="true"
          className={`hidden ${imageClass} dark:block`}
          onError={() => setFailed((prev) => ({ ...prev, dark: true }))}
        />
      )}
    </>
  )
}

export default StoreLogo
