import { MedusaService } from "@medusajs/framework/utils"
import {
  CloudFile,
  CloudFileBlockedCustomer,
  CloudFileHistory,
  CloudFileProduct,
  CloudFileProductOption,
} from "./models"

export const CLOUD_MODULE = "cloud"

export type CloudFileRecord = {
  id: string
  name: string
  name_file: string
  version: string
  size: number
  format: string
  mime_type: string
  storage_key: string
  upload_at: Date | string
  is_active: boolean
  archived_at?: Date | string | null
  created_at?: Date | string
  updated_at?: Date | string
}

export type CloudOptionLink = {
  product_id: string
  option_id: string
  option_value_id: string
}

export type CloudFileSnapshot = {
  name: string
  name_file: string
  version: string
  size: number
  format: string
  is_active: boolean
  product_eligible: string[]
  option_eligible: CloudOptionLink[]
  blocked_user: string[]
}

export type CloudActor = {
  actor_id: string | null
  actor_name: string | null
}

type CloudFileCreateInput = {
  name: string
  name_file: string
  version: string
  size: number
  format: string
  mime_type: string
  storage_key: string
  upload_at: Date
  is_active: boolean
}

type CloudFileUpdateInput = {
  name?: string
  name_file?: string
  version?: string
  size?: number
  format?: string
  mime_type?: string
  storage_key?: string
  upload_at?: Date
  is_active?: boolean
  archived_at?: Date | null
}

class CloudModuleService extends MedusaService({
  CloudFile,
  CloudFileProduct,
  CloudFileProductOption,
  CloudFileBlockedCustomer,
  CloudFileHistory,
}) {
  async createFileWithRelations(
    data: CloudFileCreateInput,
    productIds: string[],
    blockedUserIds: string[],
    optionLinks: CloudOptionLink[],
    actor: CloudActor
  ) {
    const file = (await this.createCloudFiles(data)) as CloudFileRecord
    await this.createCloudFileProducts(
      productIds.map((product_id) => ({
        cloud_file_id: file.id,
        product_id,
      }))
    )
    if (optionLinks.length) {
      await this.createCloudFileProductOptions(
        optionLinks.map((link) => ({
          cloud_file_id: file.id,
          product_id: link.product_id,
          option_id: link.option_id,
          option_value_id: link.option_value_id,
        }))
      )
    }
    if (blockedUserIds.length) {
      await this.createCloudFileBlockedCustomers(
        blockedUserIds.map((customer_id) => ({
          cloud_file_id: file.id,
          customer_id,
        }))
      )
    }
    const snapshot = await this.buildSnapshot(file)
    await this.addHistory({
      file_id: file.id,
      action: "upload",
      actor,
      before: null,
      after: snapshot,
    })
    return file
  }

  async updateFileWithRelations(
    fileId: string,
    changes: CloudFileUpdateInput,
    productIds: string[] | undefined,
    blockedUserIds: string[] | undefined,
    optionLinks: CloudOptionLink[] | undefined,
    actor: CloudActor
  ) {
    const beforeFile = await this.getFileRecord(fileId)
    if (!beforeFile) {
      return null
    }
    const beforeSnapshot = await this.buildSnapshot(beforeFile)
    const beforeProducts = [...beforeSnapshot.product_eligible]
    const beforeBlocked = [...beforeSnapshot.blocked_user]

    const fileChanged = Object.keys(changes).some(
      (key) =>
        (beforeFile as unknown as Record<string, unknown>)[key] !==
        (changes as Record<string, unknown>)[key]
    )

    if (fileChanged) {
      await this.updateCloudFiles({
        id: fileId,
        ...changes,
      } as unknown as Parameters<typeof this.updateCloudFiles>[0])
    }

    if (productIds !== undefined) {
      await this.replaceProducts(fileId, productIds)
    }
    if (optionLinks !== undefined) {
      await this.replaceProductOptions(fileId, optionLinks)
    }
    if (blockedUserIds !== undefined) {
      await this.replaceBlockedCustomers(fileId, blockedUserIds)
    }

    const afterFile = (await this.getFileRecord(fileId)) ?? beforeFile
    const afterSnapshot = await this.buildSnapshot(afterFile)

    const isReupload =
      changes.storage_key !== undefined &&
      changes.storage_key !== beforeFile.storage_key

    if (isReupload) {
      await this.addHistory({
        file_id: fileId,
        action: "reupload",
        actor,
        before: {
          name_file: beforeFile.name_file,
          size: beforeFile.size,
          format: beforeFile.format,
        },
        after: {
          name_file: afterFile.name_file,
          size: afterFile.size,
          format: afterFile.format,
        },
      })
    }

    const scalarChanges: Record<string, { before: unknown; after: unknown }> =
      {}
    for (const key of ["name", "version"] as const) {
      if (beforeFile[key] !== afterFile[key]) {
        scalarChanges[key] = { before: beforeFile[key], after: afterFile[key] }
      }
    }
    if (Object.keys(scalarChanges).length) {
      await this.addHistory({
        file_id: fileId,
        action: "edit",
        actor,
        before: Object.fromEntries(
          Object.entries(scalarChanges).map(([k, v]) => [k, v.before])
        ),
        after: Object.fromEntries(
          Object.entries(scalarChanges).map(([k, v]) => [k, v.after])
        ),
      })
    }

    if (beforeFile.is_active !== afterFile.is_active) {
      await this.addHistory({
        file_id: fileId,
        action: "is_active",
        actor,
        before: { is_active: beforeFile.is_active },
        after: { is_active: afterFile.is_active },
      })
    }

    if (
      JSON.stringify([...beforeProducts].sort()) !==
        JSON.stringify([...afterSnapshot.product_eligible].sort()) ||
      JSON.stringify(beforeSnapshot.option_eligible) !==
        JSON.stringify(afterSnapshot.option_eligible)
    ) {
      await this.addHistory({
        file_id: fileId,
        action: "product_eligible",
        actor,
        before: {
          product_eligible: beforeProducts,
          option_eligible: beforeSnapshot.option_eligible,
        },
        after: {
          product_eligible: afterSnapshot.product_eligible,
          option_eligible: afterSnapshot.option_eligible,
        },
      })
    }

    if (
      JSON.stringify([...beforeBlocked].sort()) !==
      JSON.stringify([...afterSnapshot.blocked_user].sort())
    ) {
      await this.addHistory({
        file_id: fileId,
        action: "blocked_user",
        actor,
        before: { blocked_user: beforeBlocked },
        after: { blocked_user: afterSnapshot.blocked_user },
      })
    }

    return afterFile
  }

  async softDeleteFile(fileId: string, actor: CloudActor) {
    const beforeFile = await this.getFileRecord(fileId)
    if (!beforeFile) {
      return null
    }
    const beforeSnapshot = await this.buildSnapshot(beforeFile)
    const archivedFile = (await this.updateCloudFiles({
      id: fileId,
      archived_at: new Date(),
      is_active: false,
    } as unknown as Parameters<typeof this.updateCloudFiles>[0])) as
      | CloudFileRecord
      | CloudFileRecord[]

    await this.addHistory({
      file_id: fileId,
      action: "delete",
      actor,
      before: beforeSnapshot,
      after: null,
    })

    return Array.isArray(archivedFile) ? archivedFile[0] : archivedFile
  }

  async restoreArchivedFile(
    fileId: string,
    wasActive: boolean,
    actor: CloudActor
  ) {
    await this.updateCloudFiles({
      id: fileId,
      archived_at: null,
      is_active: wasActive,
    } as unknown as Parameters<typeof this.updateCloudFiles>[0])

    const histories = await this.listCloudFileHistories({
      file_id: fileId,
      action: "delete",
    })
    const latest = histories[histories.length - 1]
    if (latest) {
      await this.deleteCloudFileHistories([latest.id])
    }
  }

  async revertUpdate(
    fileId: string,
    before: {
      fields: CloudFileUpdateInput
      productIds: string[]
      blockedUserIds: string[]
      optionLinks: CloudOptionLink[]
    }
  ) {
    await this.updateCloudFiles({
      id: fileId,
      ...before.fields,
    } as unknown as Parameters<typeof this.updateCloudFiles>[0])
    await this.replaceProducts(fileId, before.productIds)
    await this.replaceProductOptions(fileId, before.optionLinks)
    await this.replaceBlockedCustomers(fileId, before.blockedUserIds)

    const histories = await this.listCloudFileHistories({ file_id: fileId })
    const recent = histories.slice(-5)
    if (recent.length) {
      await this.deleteCloudFileHistories(recent.map((item) => item.id))
    }
  }

  async getFileRecord(fileId: string) {
    const [file] = await this.listCloudFiles({ id: fileId })
    return (file as CloudFileRecord | undefined) ?? null
  }

  async getFileLinkIds(fileId: string) {
    const [products, blocked, options] = await Promise.all([
      this.listCloudFileProducts({ cloud_file_id: fileId }),
      this.listCloudFileBlockedCustomers({ cloud_file_id: fileId }),
      this.listCloudFileProductOptions({ cloud_file_id: fileId }),
    ])
    return {
      productIds: products.map((item) => item.product_id),
      blockedUserIds: blocked.map((item) => item.customer_id),
      optionEligible: options
        .map((item) => ({
          product_id: item.product_id,
          option_id: item.option_id,
          option_value_id: item.option_value_id,
        }))
        .sort(
          (a, b) =>
            a.product_id.localeCompare(b.product_id) ||
            a.option_id.localeCompare(b.option_id) ||
            a.option_value_id.localeCompare(b.option_value_id)
        ),
    }
  }

  async buildSnapshot(file: CloudFileRecord): Promise<CloudFileSnapshot> {
    const { productIds, blockedUserIds, optionEligible } =
      await this.getFileLinkIds(file.id)
    return {
      name: file.name,
      name_file: file.name_file,
      version: file.version,
      size: Number(file.size),
      format: file.format,
      is_active: file.is_active,
      product_eligible: productIds,
      option_eligible: optionEligible,
      blocked_user: blockedUserIds,
    }
  }

  async listActiveFilesWithLinks() {
    const allFiles = (await this.listCloudFiles({}, {
      order: { upload_at: "DESC" },
    })) as CloudFileRecord[]
    const active = allFiles.filter((file) => !file.archived_at)
    const [products, blocked, options] = await Promise.all([
      this.listCloudFileProducts({}),
      this.listCloudFileBlockedCustomers({}),
      this.listCloudFileProductOptions({}),
    ])
    return active.map((file) => ({
      file,
      productIds: products
        .filter((link) => link.cloud_file_id === file.id)
        .map((link) => link.product_id),
      optionEligible: options
        .filter((link) => link.cloud_file_id === file.id)
        .map((link) => ({
          product_id: link.product_id,
          option_id: link.option_id,
          option_value_id: link.option_value_id,
        }))
        .sort(
          (a, b) =>
            a.product_id.localeCompare(b.product_id) ||
            a.option_id.localeCompare(b.option_id) ||
            a.option_value_id.localeCompare(b.option_value_id)
        ),
      blockedUserIds: blocked
        .filter((link) => link.cloud_file_id === file.id)
        .map((link) => link.customer_id),
    }))
  }

  async addHistory(input: {
    file_id: string
    action: string
    actor: CloudActor
    before: unknown
    after: unknown
  }) {
    return this.createCloudFileHistories({
      file_id: input.file_id,
      action: input.action,
      actor_id: input.actor.actor_id,
      actor_name: input.actor.actor_name,
      before: input.before as Record<string, unknown> | null,
      after: input.after as Record<string, unknown> | null,
    })
  }

  async listRecentHistory(limit = 100) {
    return this.listCloudFileHistories(
      {},
      { order: { created_at: "DESC" }, take: limit }
    )
  }

  async replaceProducts(fileId: string, productIds: string[]) {
    const existing = await this.listCloudFileProducts({
      cloud_file_id: fileId,
    })
    if (existing.length) {
      await this.deleteCloudFileProducts(existing.map((item) => item.id))
    }
    const unique = Array.from(new Set(productIds)).filter(Boolean)
    if (unique.length) {
      await this.createCloudFileProducts(
        unique.map((product_id) => ({
          cloud_file_id: fileId,
          product_id,
        }))
      )
    }
  }

  async replaceProductOptions(fileId: string, optionLinks: CloudOptionLink[]) {
    const existing = await this.listCloudFileProductOptions({
      cloud_file_id: fileId,
    })
    if (existing.length) {
      await this.deleteCloudFileProductOptions(
        existing.map((item) => item.id)
      )
    }

    const seen = new Set<string>()
    const unique = optionLinks.filter((link) => {
      if (!link.product_id || !link.option_id || !link.option_value_id) {
        return false
      }
      const key = `${link.product_id}:${link.option_value_id}`
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })

    if (unique.length) {
      await this.createCloudFileProductOptions(
        unique.map((link) => ({
          cloud_file_id: fileId,
          product_id: link.product_id,
          option_id: link.option_id,
          option_value_id: link.option_value_id,
        }))
      )
    }
  }

  async replaceBlockedCustomers(fileId: string, customerIds: string[]) {
    const existing = await this.listCloudFileBlockedCustomers({
      cloud_file_id: fileId,
    })
    if (existing.length) {
      await this.deleteCloudFileBlockedCustomers(
        existing.map((item) => item.id)
      )
    }
    const unique = Array.from(new Set(customerIds)).filter(Boolean)
    if (unique.length) {
      await this.createCloudFileBlockedCustomers(
        unique.map((customer_id) => ({
          cloud_file_id: fileId,
          customer_id,
        }))
      )
    }
  }
}

export default CloudModuleService
