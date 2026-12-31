import { NextRequest } from "next/server"
import { getAuthHeaders } from "@lib/data/cookies"

const BACKEND_URL =
  process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL || "http://localhost:9000"

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ orderId: string; fileId: string }> }
) {
  const { orderId, fileId } = await context.params
  const auth = await getAuthHeaders()
  const upstream = await fetch(
    `${BACKEND_URL}/store/qris/orders/${orderId}/downloads/${fileId}`,
    {
      method: "GET",
      headers: {
        ...auth,
        "x-publishable-api-key": process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY || "",
      },
      cache: "no-store",
    }
  )

  if (!upstream.ok) {
    const text = await upstream.text()
    return new Response(text, {
      status: upstream.status,
      headers: {
        "Content-Type":
          upstream.headers.get("content-type") || "application/json",
      },
    })
  }

  return new Response(upstream.body, {
    status: 200,
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition":
        upstream.headers.get("content-disposition") || "attachment",
      "Cache-Control": "private, no-store",
    },
  })
}
