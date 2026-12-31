import { NextRequest } from "next/server"
import { getAuthHeaders } from "@lib/data/cookies"

const BACKEND_URL =
  process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL || "http://localhost:9000"

const backendHeaders = async () => {
  const auth = await getAuthHeaders()
  return {
    ...auth,
    "x-publishable-api-key": process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY || "",
  }
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ orderId: string }> }
) {
  const { orderId } = await context.params
  const upstream = await fetch(
    `${BACKEND_URL}/store/qris/orders/${orderId}/proof`,
    {
      method: "GET",
      headers: await backendHeaders(),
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
      "Content-Type":
        upstream.headers.get("content-type") || "application/octet-stream",
      "Cache-Control": "private, no-store",
    },
  })
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ orderId: string }> }
) {
  const { orderId } = await context.params
  const input = await request.formData()
  const file = input.get("file")

  if (!(file instanceof File)) {
    return Response.json({ message: "File wajib dipilih." }, { status: 400 })
  }

  const form = new FormData()
  form.append("file", file, file.name)

  const upstream = await fetch(
    `${BACKEND_URL}/store/qris/orders/${orderId}/proof`,
    {
      method: "POST",
      headers: await backendHeaders(),
      body: form,
      cache: "no-store",
    }
  )

  return new Response(await upstream.text(), {
    status: upstream.status,
    headers: { "Content-Type": "application/json" },
  })
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ orderId: string }> }
) {
  const { orderId } = await context.params
  const upstream = await fetch(
    `${BACKEND_URL}/store/qris/orders/${orderId}/proof`,
    {
      method: "DELETE",
      headers: await backendHeaders(),
      cache: "no-store",
    }
  )

  return new Response(await upstream.text(), {
    status: upstream.status,
    headers: { "Content-Type": "application/json" },
  })
}
