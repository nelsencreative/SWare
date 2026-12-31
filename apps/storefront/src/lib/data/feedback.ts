"use server"

import { sdk } from "@lib/config"
import type {
  StoreHelpReport,
  StoreTestimonial,
  StoreTestimonialPreview,
} from "@lib/util/feedback"
import { getAuthHeaders } from "./cookies"

export const listTestimonials = async (): Promise<StoreTestimonial[]> => {
  try {
    const { testimonials } = await sdk.client.fetch<{
      testimonials: StoreTestimonial[]
    }>("/store/testimonials", {
      method: "GET",
      cache: "no-store",
    })
    return testimonials ?? []
  } catch {
    return []
  }
}

export const listTestimonialPreviews = async (
  limit = 6
): Promise<StoreTestimonialPreview[]> => {
  try {
    const { testimonials } = await sdk.client.fetch<{
      testimonials: StoreTestimonialPreview[]
    }>("/store/testimonials/preview", {
      method: "GET",
      query: { limit },
      next: { revalidate: 60 },
    })
    return testimonials ?? []
  } catch {
    return []
  }
}

export const retrieveOrderTestimonial = async (
  orderId: string
): Promise<StoreTestimonial | null> => {
  const headers = {
    ...(await getAuthHeaders()),
  }
  try {
    const { testimonial } = await sdk.client.fetch<{
      testimonial: StoreTestimonial | null
    }>(`/store/testimonials/order/${orderId}`, {
      method: "GET",
      headers,
      cache: "no-store",
    })
    return testimonial ?? null
  } catch {
    return null
  }
}

export const submitTestimonial = async (input: {
  orderId: string
  name: string
  rating: number
  message: string
}): Promise<{
  success: boolean
  error: string | null
  testimonial: StoreTestimonial | null
}> => {
  const headers = {
    ...(await getAuthHeaders()),
  }
  try {
    const { testimonial } = await sdk.client.fetch<{
      testimonial: StoreTestimonial
    }>("/store/testimonials", {
      method: "POST",
      headers,
      body: {
        order_id: input.orderId,
        name: input.name,
        rating: input.rating,
        message: input.message,
      },
      cache: "no-store",
    })
    return { success: true, error: null, testimonial }
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Gagal mengirim testimoni.",
      testimonial: null,
    }
  }
}

export const listOrderHelpReports = async (
  orderId: string
): Promise<StoreHelpReport[]> => {
  const headers = {
    ...(await getAuthHeaders()),
  }
  try {
    const { reports } = await sdk.client.fetch<{
      reports: StoreHelpReport[]
    }>("/store/help-reports", {
      method: "GET",
      query: { order_id: orderId },
      headers,
      cache: "no-store",
    })
    return reports ?? []
  } catch {
    return []
  }
}

export const submitHelpReport = async (input: {
  message: string
  orderId?: string | null
  source?: string
}): Promise<{ success: boolean; error: string | null }> => {
  const headers = {
    ...(await getAuthHeaders()),
  }
  try {
    await sdk.client.fetch("/store/help-reports", {
      method: "POST",
      headers,
      body: {
        message: input.message,
        order_id: input.orderId ?? null,
        source: input.source ?? "other",
      },
      cache: "no-store",
    })
    return { success: true, error: null }
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Gagal mengirim laporan.",
    }
  }
}
