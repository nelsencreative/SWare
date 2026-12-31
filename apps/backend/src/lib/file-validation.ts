import path from "path"

export type UploadedFileLike = {
  originalname: string
  mimetype: string
  size: number
  buffer: Buffer
}

export const MAX_PAYMENT_PROOF_SIZE = 5 * 1024 * 1024
export const MAX_CLOUD_FILE_SIZE = 50 * 1024 * 1024
export const MAX_HUB_ICON_SIZE = 5 * 1024 * 1024
export const MAX_HUB_IMAGE_SIZE = 10 * 1024 * 1024

const PAYMENT_PROOF_FORMATS: Record<string, string[]> = {
  jpg: ["image/jpeg", "image/jpg"],
  jpeg: ["image/jpeg", "image/jpg"],
  png: ["image/png"],
  webp: ["image/webp"],
}

const CLOUD_FILE_FORMATS: Record<string, string[]> = {
  zip: [
    "application/zip",
    "application/x-zip-compressed",
    "application/x-zip",
    "multipart/x-zip",
    "application/octet-stream",
  ],
  "7z": ["application/x-7z-compressed", "application/octet-stream"],
  tar: ["application/x-tar", "application/octet-stream"],
  gz: ["application/gzip", "application/x-gzip", "application/octet-stream"],
  tgz: ["application/gzip", "application/x-gzip", "application/octet-stream"],
  pdf: ["application/pdf", "application/octet-stream"],
  txt: ["text/plain", "application/octet-stream"],
  md: ["text/markdown", "text/plain", "application/octet-stream"],
  json: ["application/json", "text/plain", "application/octet-stream"],
  csv: ["text/csv", "application/vnd.ms-excel", "text/plain", "application/octet-stream"],
  docx: ["application/vnd.openxmlformats-officedocument.wordprocessingml.document", "application/octet-stream"],
  xlsx: ["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "application/octet-stream"],
  pptx: ["application/vnd.openxmlformats-officedocument.presentationml.presentation", "application/octet-stream"],
  png: ["image/png", "application/octet-stream"],
  jpg: ["image/jpeg", "image/jpg", "application/octet-stream"],
  jpeg: ["image/jpeg", "image/jpg", "application/octet-stream"],
  webp: ["image/webp", "application/octet-stream"],
  mp4: ["video/mp4", "application/octet-stream"],
}

const BLOCKED_EXTENSIONS = new Set([
  "exe",
  "bat",
  "cmd",
  "com",
  "msi",
  "scr",
  "ps1",
  "vbs",
  "js",
  "mjs",
  "cjs",
  "jar",
  "php",
  "py",
  "sh",
  "bash",
  "html",
  "htm",
  "svg",
  "dll",
  "so",
  "bin",
  "app",
  "apk",
])

export const ALLOWED_CLOUD_FORMATS = Object.keys(CLOUD_FILE_FORMATS).filter(
  (ext) => !["jpg", "jpeg"].includes(ext)
).concat("jpg", "jpeg")

export const sanitizeDisplayFilename = (value: string): string => {
  const base = path.basename(value || "file")
  return base
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .replace(/[\\/]/g, "_")
    .trim()
    .slice(0, 255) || "file"
}

const getExtension = (filename: string): string => {
  const ext = path.extname(filename).replace(".", "").toLowerCase()
  return ext
}

const matchesMagic = (buffer: Buffer, ext: string): boolean => {
  if (ext === "jpg" || ext === "jpeg") {
    return (
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    )
  }
  if (ext === "png") {
    return (
      buffer.length >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    )
  }
  if (ext === "webp") {
    return (
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP"
    )
  }
  if (ext === "zip" || ext === "docx" || ext === "xlsx" || ext === "pptx") {
    return buffer.length >= 4 && buffer[0] === 0x50 && buffer[1] === 0x4b
  }
  return true
}

export type FileValidationResult =
  | { ok: true; extension: string; format: string; mimeType: string }
  | { ok: false; error: string }

export const validatePaymentProofFile = (
  file: UploadedFileLike | undefined | null
): FileValidationResult => {
  if (!file || !file.buffer?.length) {
    return { ok: false, error: "File bukti transfer wajib dipilih." }
  }

  if (file.size > MAX_PAYMENT_PROOF_SIZE) {
    return { ok: false, error: "Ukuran bukti transfer maksimal 5 MB." }
  }

  const ext = getExtension(file.originalname)
  const allowedMimes = PAYMENT_PROOF_FORMATS[ext]

  if (!allowedMimes) {
    return {
      ok: false,
      error: "Format bukti transfer harus JPG, JPEG, PNG, atau WEBP.",
    }
  }

  if (!allowedMimes.includes(file.mimetype.toLowerCase())) {
    return {
      ok: false,
      error: "MIME type bukti transfer tidak sesuai dengan format file.",
    }
  }

  if (!matchesMagic(file.buffer, ext)) {
    return {
      ok: false,
      error: "Isi file bukti transfer tidak valid.",
    }
  }

  return {
    ok: true,
    extension: ext,
    format: ext,
    mimeType: file.mimetype.toLowerCase(),
  }
}

export const validateHubImage = (
  file: UploadedFileLike | undefined | null,
  maxSize: number,
  label: string
): FileValidationResult => {
  if (!file || !file.buffer?.length) {
    return { ok: false, error: `${label} wajib dipilih.` }
  }

  if (file.size > maxSize) {
    return {
      ok: false,
      error: `Ukuran ${label.toLowerCase()} maksimal ${Math.round(maxSize / (1024 * 1024))} MB.`,
    }
  }

  const ext = getExtension(file.originalname)
  const allowedMimes = PAYMENT_PROOF_FORMATS[ext]

  if (!allowedMimes) {
    return {
      ok: false,
      error: `${label} harus berupa file JPG, JPEG, PNG, atau WEBP.`,
    }
  }

  if (!allowedMimes.includes(file.mimetype.toLowerCase())) {
    return {
      ok: false,
      error: `MIME type ${label.toLowerCase()} tidak sesuai dengan format file.`,
    }
  }

  if (!matchesMagic(file.buffer, ext)) {
    return { ok: false, error: `Isi file ${label.toLowerCase()} tidak valid.` }
  }

  return {
    ok: true,
    extension: ext,
    format: ext,
    mimeType: file.mimetype.toLowerCase(),
  }
}

export const validateCloudFile = (
  file: UploadedFileLike | undefined | null
): FileValidationResult => {
  if (!file || !file.buffer?.length) {
    return { ok: false, error: "File wajib dipilih." }
  }

  if (file.size > MAX_CLOUD_FILE_SIZE) {
    return { ok: false, error: "Ukuran file maksimal 50 MB." }
  }

  const ext = getExtension(file.originalname)

  if (!ext || BLOCKED_EXTENSIONS.has(ext)) {
    return {
      ok: false,
      error: "Format file tidak diizinkan.",
    }
  }

  const allowedMimes = CLOUD_FILE_FORMATS[ext]

  if (!allowedMimes) {
    return {
      ok: false,
      error: `Format .${ext} tidak diizinkan. Format yang diizinkan: ${ALLOWED_CLOUD_FORMATS.join(", ")}.`,
    }
  }

  if (!allowedMimes.includes(file.mimetype.toLowerCase())) {
    return {
      ok: false,
      error: "MIME type file tidak sesuai dengan ekstensi file.",
    }
  }

  if (!matchesMagic(file.buffer, ext)) {
    return { ok: false, error: "Isi file tidak valid untuk formatnya." }
  }

  return {
    ok: true,
    extension: ext,
    format: ext,
    mimeType: file.mimetype.toLowerCase(),
  }
}
