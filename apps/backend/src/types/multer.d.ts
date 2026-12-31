declare module "multer" {
  type MulterFile = {
    fieldname: string
    originalname: string
    encoding: string
    mimetype: string
    size: number
    buffer: Buffer
  }

  type MulterOptions = {
    storage?: unknown
    limits?: {
      fileSize?: number
      files?: number
      fields?: number
    }
  }

  type MulterMiddleware = (
    req: Record<string, unknown>,
    res: unknown,
    callback: (error: unknown) => void
  ) => void

  interface MulterInstance {
    single(fieldName: string): MulterMiddleware
    array(fieldName: string, maxCount?: number): MulterMiddleware
    fields(
      fields: { name: string; maxCount?: number }[]
    ): MulterMiddleware
  }

  interface Multer {
    (options?: MulterOptions): MulterInstance
    memoryStorage(): unknown
  }

  const multer: Multer
  export default multer
}
