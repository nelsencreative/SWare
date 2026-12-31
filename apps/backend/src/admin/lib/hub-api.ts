export type AdminHubImage = {
  id: string
  file_name: string
  mime_type: string
  size: number
  url: string
}

export type AdminHubProject = {
  id: string
  name: string
  slug: string
  tagline: string
  description: string
  status: string
  platform: string | null
  release_label: string | null
  release_date: string | null
  link_url: string | null
  link_name: string | null
  features: string[]
  sort_order: number
  is_active: boolean
  has_icon: boolean
  icon_url: string | null
  icon_file_name: string | null
  images: AdminHubImage[]
  created_at?: string
  updated_at?: string
}

export const HUB_STATUS_OPTIONS = [
  "Live",
  "Beta",
  "In Development",
  "Coming Soon",
  "Maintenance",
  "Archived",
]

export const MAX_HUB_ICON_SIZE = 5 * 1024 * 1024
export const MAX_HUB_IMAGE_SIZE = 10 * 1024 * 1024

export const HUB_IMAGE_EXTENSIONS = ["png", "jpg", "jpeg", "webp"]

export const adminHubFetch = async <T>(
  url: string,
  init?: RequestInit
): Promise<T> => {
  const response = await fetch(url, {
    ...init,
    credentials: "include",
    headers: {
      ...(init?.body instanceof FormData
        ? {}
        : { "Content-Type": "application/json" }),
      ...(init?.headers ?? {}),
    },
  })
  const data = (await response.json().catch(() => ({}))) as {
    message?: string
  }
  if (!response.ok) {
    throw new Error(data.message || "Request failed")
  }
  return data as T
}

export const uploadHubWithProgress = <T>(
  url: string,
  formData: FormData,
  onProgress?: (percent: number) => void
): Promise<T> => {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open("POST", url)
    xhr.withCredentials = true
    xhr.responseType = "text"

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100))
      }
    }

    xhr.onload = () => {
      let parsed: unknown = {}
      try {
        parsed = JSON.parse(xhr.responseText || "{}")
      } catch {
        parsed = {}
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(parsed as T)
      } else {
        const message =
          (parsed as { message?: string })?.message ||
          `Upload gagal (${xhr.status})`
        reject(new Error(message))
      }
    }

    xhr.onerror = () => reject(new Error("Upload gagal. Periksa koneksi."))
    xhr.onabort = () => reject(new Error("Upload dibatalkan."))
    xhr.send(formData)
  })
}

export const validateHubImageFile = (
  file: File,
  maxSize: number
): string | null => {
  if (file.size > maxSize) {
    return `Ukuran file maksimal ${Math.round(maxSize / (1024 * 1024))} MB.`
  }
  const ext = file.name.split(".").pop()?.toLowerCase() ?? ""
  if (!HUB_IMAGE_EXTENSIONS.includes(ext)) {
    return `Format .${ext || "?"} tidak diizinkan. Gunakan PNG, JPG, JPEG, atau WEBP.`
  }
  return null
}

export const formatHubBytes = (bytes: number): string => {
  if (!Number.isFinite(bytes) || bytes < 0) return "-"
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export const hubsPublicPath = (slug: string) => `/hub/${slug}`

export const formatHubDate = (value?: string | null): string => {
  if (!value) return "-"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "-"
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(date)
}
