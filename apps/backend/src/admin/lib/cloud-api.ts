export type AdminCloudOptionLink = {
  product_id: string
  option_id: string
  option_value_id: string
}

export type AdminCloudFile = {
  id: string
  name: string
  name_file: string
  version: string
  size: number
  format: string
  mime_type: string
  upload_at: string
  is_active: boolean
  archived_at: string | null
  created_at?: string
  updated_at?: string
  product_eligible: string[]
  option_eligible?: AdminCloudOptionLink[]
  blocked_user: string[]
  has_file: boolean
}

export type AdminCloudHistory = {
  id: string
  file_id: string
  action: string
  actor_id: string | null
  actor_name: string | null
  before: Record<string, unknown> | null
  after: Record<string, unknown> | null
  created_at: string | null
}

export type AdminProductOptionValue = {
  id: string
  value: string
}

export type AdminProductOptionGroup = {
  id: string
  title: string
  values?: AdminProductOptionValue[] | null
}

export type AdminProductOption = {
  id: string
  title: string
  thumbnail?: string | null
  handle?: string | null
  status?: string | null
  options?: AdminProductOptionGroup[] | null
}

export type AdminCustomerOption = {
  id: string
  email: string
  first_name?: string | null
  last_name?: string | null
}

export const ALLOWED_CLOUD_EXTENSIONS = [
  "zip",
  "7z",
  "tar",
  "gz",
  "tgz",
  "pdf",
  "txt",
  "md",
  "json",
  "csv",
  "docx",
  "xlsx",
  "pptx",
  "png",
  "jpg",
  "jpeg",
  "webp",
  "mp4",
]

export const MAX_CLOUD_FILE_SIZE = 50 * 1024 * 1024

export const adminCloudFetch = async <T>(
  url: string,
  init?: RequestInit
): Promise<T> => {
  const response = await fetch(url, {
    ...init,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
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

export const uploadCloudFileWithProgress = <T>(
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

export const formatCloudSize = (bytes: number): string => {
  if (!Number.isFinite(bytes) || bytes < 0) {
    return "-"
  }
  if (bytes < 1024) {
    return `${bytes} B`
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export const validateCloudFileClient = (file: File): string | null => {
  if (file.size > MAX_CLOUD_FILE_SIZE) {
    return "Ukuran file maksimal 50 MB."
  }
  const ext = file.name.split(".").pop()?.toLowerCase() ?? ""
  if (!ext || !ALLOWED_CLOUD_EXTENSIONS.includes(ext)) {
    return `Format .${ext || "?"} tidak diizinkan.`
  }
  return null
}
