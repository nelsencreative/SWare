import { createReadStream } from "fs"
import fs from "fs/promises"
import path from "path"
import crypto from "crypto"
import { MedusaError } from "@medusajs/framework/utils"

export const STORAGE_ROOT = process.env.SWARE_STORAGE_DIR
  ? path.resolve(process.env.SWARE_STORAGE_DIR)
  : path.resolve(process.cwd(), "..", "..", ".sware-storage")

export const STORAGE_BUCKETS = {
  paymentProofs: "payment-proofs",
  cloudFiles: "cloud-files",
  hubMedia: "hub-media",
} as const

export type StorageBucket =
  (typeof STORAGE_BUCKETS)[keyof typeof STORAGE_BUCKETS]

const SAFE_KEY_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9/_-]*\.[a-zA-Z0-9]+$/

export const resolveStoragePath = (key: string): string => {
  if (!SAFE_KEY_PATTERN.test(key) || key.includes("..")) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Invalid storage key."
    )
  }

  const resolved = path.resolve(STORAGE_ROOT, key)
  const relative = path.relative(STORAGE_ROOT, resolved)

  if (
    relative.startsWith("..") ||
    path.isAbsolute(relative) ||
    !relative.length
  ) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Invalid storage key."
    )
  }

  return resolved
}

export const saveBufferToStorage = async (
  bucket: StorageBucket,
  buffer: Buffer,
  extension: string
): Promise<string> => {
  const cleanExt = extension.replace(/[^a-zA-Z0-9]/g, "").toLowerCase()
  const filename = `${crypto.randomUUID()}${cleanExt ? `.${cleanExt}` : ""}`
  const key = `${bucket}/${filename}`
  const filePath = resolveStoragePath(key)

  await fs.mkdir(path.dirname(filePath), { recursive: true })
  await fs.writeFile(filePath, buffer)

  return key
}

export const storageFileExists = async (key: string): Promise<boolean> => {
  try {
    await fs.access(resolveStoragePath(key), fs.constants.F_OK)
    return true
  } catch {
    return false
  }
}

export const readStorageFile = async (key: string): Promise<Buffer> => {
  return fs.readFile(resolveStoragePath(key))
}

export const createStorageReadStream = (key: string) => {
  return createReadStream(resolveStoragePath(key))
}

export const deleteStorageFile = async (key: string): Promise<void> => {
  try {
    await fs.unlink(resolveStoragePath(key))
  } catch (error) {
    if ((error as NodeJS.ErrnoException)?.code !== "ENOENT") {
      throw error
    }
  }
}
