"use server"

import { sdk } from "@lib/config"
import type { StoreOrderDownloads } from "@lib/util/downloads"
import type { StoreQrisPayment } from "@lib/util/qris"
import { revalidateTag } from "next/cache"
import { getAuthHeaders, getCacheTag } from "./cookies"

export const retrieveQrisPayment = async (
  orderId: string
): Promise<StoreQrisPayment | null> => {
  const headers = {
    ...(await getAuthHeaders()),
  }

  try {
    const { payment } = await sdk.client.fetch<{
      payment: StoreQrisPayment | null
    }>(`/store/qris/orders/${orderId}`, {
      method: "GET",
      headers,
      cache: "no-store",
    })

    return payment
  } catch {
    return null
  }
}

export const confirmQrisPayment = async (
  orderId: string
): Promise<{
  success: boolean
  error: string | null
  payment: StoreQrisPayment | null
}> => {
  const headers = {
    ...(await getAuthHeaders()),
  }

  try {
    const { payment } = await sdk.client.fetch<{
      payment: StoreQrisPayment
    }>(`/store/qris/orders/${orderId}/confirm`, {
      method: "POST",
      headers,
      body: {},
      cache: "no-store",
    })

    return { success: true, error: null, payment }
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Gagal mengonfirmasi pembayaran.",
      payment: null,
    }
  }
}

export const retrieveOrderDownloads = async (
  orderId: string
): Promise<StoreOrderDownloads | null> => {
  const headers = {
    ...(await getAuthHeaders()),
  }

  try {
    return await sdk.client.fetch<StoreOrderDownloads>(
      `/store/qris/orders/${orderId}/downloads`,
      {
        method: "GET",
        headers,
        cache: "no-store",
      }
    )
  } catch {
    return null
  }
}

export const cancelQrisOrder = async (
  orderId: string
): Promise<{ success: boolean; error: string | null }> => {
  const headers = {
    ...(await getAuthHeaders()),
  }

  try {
    await sdk.client.fetch(`/store/qris/orders/${orderId}/cancel`, {
      method: "POST",
      headers,
      body: {},
      cache: "no-store",
    })

    const orderCacheTag = await getCacheTag("orders")
    if (orderCacheTag) {
      revalidateTag(orderCacheTag, { expire: 0 })
    }

    return { success: true, error: null }
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Could not cancel the order.",
    }
  }
}
