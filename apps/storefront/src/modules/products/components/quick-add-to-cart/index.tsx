"use client"

import React, { useRef, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { addToCart } from "@lib/data/cart"
import { notifyCartUpdated } from "@lib/util/cart-events"

type QuickAddToCartButtonProps = {
  variantId?: string | null
  disabled?: boolean
  label?: string
  className?: string
}

const QuickAddToCartButton = ({
  variantId,
  disabled,
  label = "Add to Cart",
  className,
}: QuickAddToCartButtonProps) => {
  const router = useRouter()
  const params = useParams()
  const countryCode = params.countryCode as string
  const busyRef = useRef(false)
  const [isAdding, setIsAdding] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleAdd = async (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault()
    event.stopPropagation()

    if (!variantId || busyRef.current) {
      return
    }

    busyRef.current = true
    setIsAdding(true)
    setError(null)

    try {
      await addToCart({ variantId, quantity: 1, countryCode })
      notifyCartUpdated()
      router.push(`/${countryCode}/cart`)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal menambahkan produk ke cart."
      )
      setIsAdding(false)
      busyRef.current = false
    }
  }

  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        onClick={handleAdd}
        disabled={!variantId || disabled || isAdding}
        data-testid="quick-add-to-cart-button"
        className={
          className ??
          "inline-flex h-10 w-full items-center justify-center border border-sware-border bg-sware-raised px-4 font-mono text-[10px] uppercase tracking-[0.14em] text-sware-fg transition-colors hover:border-sware-brand hover:text-sware-brand disabled:cursor-not-allowed disabled:opacity-50"
        }
      >
        {isAdding ? "Adding..." : label}
      </button>
      {error && (
        <span
          className="text-xs text-red-600 dark:text-red-400"
          role="alert"
          data-testid="quick-add-error"
        >
          {error}
        </span>
      )}
    </div>
  )
}

export default QuickAddToCartButton
