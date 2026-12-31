import multer from "multer"
import { MedusaError } from "@medusajs/framework/utils"
import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { NextFunction } from "express"

export type UploadedFile = {
  fieldname: string
  originalname: string
  encoding: string
  mimetype: string
  size: number
  buffer: Buffer
}

export const singleFileUploadMiddleware = (
  maxFileSize: number,
  fieldName = "file"
) => {
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: maxFileSize,
      files: 1,
    },
  }).single(fieldName)

  return <Req extends MedusaRequest>(
    req: Req,
    res: MedusaResponse,
    next: NextFunction
  ) => {
    upload(
      req as unknown as Record<string, unknown>,
      res as unknown,
      (error: unknown) => {
        if (!error) {
          next()
          return
        }

        const code = (error as { code?: string }).code

        if (code === "LIMIT_FILE_SIZE") {
          const maxMb = Math.round(maxFileSize / (1024 * 1024))
          next(
            new MedusaError(
              MedusaError.Types.INVALID_DATA,
              `Ukuran file maksimal ${maxMb} MB.`
            )
          )
          return
        }

        if (code === "LIMIT_UNEXPECTED_FILE") {
          next(
            new MedusaError(
              MedusaError.Types.INVALID_DATA,
              `Field file tidak valid. Gunakan field "${fieldName}".`
            )
          )
          return
        }

        next(
          new MedusaError(
            MedusaError.Types.INVALID_DATA,
            "Upload file gagal."
          )
        )
      }
    )
  }
}

export const multiFileUploadMiddleware = (
  fields: { name: string; maxCount: number }[],
  maxFileSize: number
) => {
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: maxFileSize,
      files: fields.reduce((total, field) => total + field.maxCount, 0),
    },
  }).fields(fields)

  return <Req extends MedusaRequest>(
    req: Req,
    res: MedusaResponse,
    next: NextFunction
  ) => {
    upload(
      req as unknown as Record<string, unknown>,
      res as unknown,
      (error: unknown) => {
        if (!error) {
          next()
          return
        }

        const code = (error as { code?: string }).code

        if (code === "LIMIT_FILE_SIZE") {
          const maxMb = Math.round(maxFileSize / (1024 * 1024))
          next(
            new MedusaError(
              MedusaError.Types.INVALID_DATA,
              `Ukuran file maksimal ${maxMb} MB.`
            )
          )
          return
        }

        if (code === "LIMIT_UNEXPECTED_FILE") {
          next(
            new MedusaError(
              MedusaError.Types.INVALID_DATA,
              "Field file tidak valid."
            )
          )
          return
        }

        next(
          new MedusaError(
            MedusaError.Types.INVALID_DATA,
            "Upload file gagal."
          )
        )
      }
    )
  }
}

export type UploadedFileMap = Record<string, UploadedFile[] | undefined>

export const getUploadedFiles = (
  req: MedusaRequest,
  fieldName: string
): UploadedFile[] => {
  const files = (req as MedusaRequest & { files?: UploadedFileMap }).files
  return files?.[fieldName] ?? []
}

