import { NextRequest } from "next/server"
import { getAuthHeaders } from "@lib/data/cookies"

const BACKEND_URL =
  process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL || "http://localhost:9000"

const backendHeaders = async () => {
  const auth = await getAuthHeaders()
  return {
    ...auth,
    "x-publishable-api-key":
      process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY || "",
  }
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ handle: string; imageId: string }> }
) {
  const { handle, imageId } = await context.params
  const upstream = await fetch(
    `${BACKEND_URL}/store/hub/projects/${encodeURIComponent(handle)}/images/${encodeURIComponent(imageId)}`,
    {
      method: "GET",
      headers: await backendHeaders(),
      cache: "no-store",
    }
  )

  if (!upstream.ok) {
    return new Response(await upstream.text(), {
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
      "Content-Type":
        upstream.headers.get("content-type") || "application/octet-stream",
      "Cache-Control": "public, max-age=300",
    },
  })
}
