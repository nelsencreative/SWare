import { CloudSolid, Pencil, Trash } from "@medusajs/icons"
import { defineRouteConfig } from "@medusajs/admin-sdk"
import {
  Badge,
  Button,
  Container,
  FocusModal,
  Heading,
  Prompt,
  Switch,
  Table,
  Text,
  toast,
} from "@medusajs/ui"
import { useCallback, useEffect, useState } from "react"
import {
  adminCloudFetch,
  formatCloudSize,
  type AdminCloudFile,
  type AdminCloudHistory,
  type AdminCustomerOption,
  type AdminProductOption,
} from "../../lib/cloud-api"
import { formatWibDateTime } from "../../lib/qris-api"
import FileFormModal from "../../components/cloud-storage/file-form-modal"

const customerLabel = (customer: AdminCustomerOption) => {
  const name = [customer.first_name, customer.last_name]
    .filter(Boolean)
    .join(" ")
    .trim()
  return name ? `${name} (${customer.email})` : customer.email
}

const actionLabel = (action: string) => {
  switch (action) {
    case "upload":
      return "Upload"
    case "edit":
      return "Edit"
    case "reupload":
      return "Re-upload"
    case "delete":
      return "Delete"
    case "is_active":
      return "Perubahan is_active"
    case "product_eligible":
      return "Perubahan product_eligible"
    case "blocked_user":
      return "Perubahan blocked_user"
    default:
      return action
  }
}

const actionColor = (action: string) => {
  switch (action) {
    case "upload":
    case "reupload":
      return "green" as const
    case "delete":
      return "red" as const
    default:
      return "grey" as const
  }
}

const CloudStoragePage = () => {
  const [loading, setLoading] = useState(true)
  const [files, setFiles] = useState<AdminCloudFile[]>([])
  const [history, setHistory] = useState<AdminCloudHistory[]>([])
  const [products, setProducts] = useState<AdminProductOption[]>([])
  const [customers, setCustomers] = useState<AdminCustomerOption[]>([])
  const [formOpen, setFormOpen] = useState(false)
  const [editingFile, setEditingFile] = useState<AdminCloudFile | null>(null)
  const [togglingId, setTogglingId] = useState<string | null>(null)
  const [deletingFile, setDeletingFile] = useState<AdminCloudFile | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [selectedHistory, setSelectedHistory] = useState<AdminCloudHistory | null>(null)

  const loadData = useCallback(async () => {
    try {
      const [cloudData, productData, customerData] = await Promise.all([
        adminCloudFetch<{ files: AdminCloudFile[]; history: AdminCloudHistory[] }>(
          "/admin/cloud/files"
        ),
        adminCloudFetch<{ products: AdminProductOption[] }>(
          "/admin/products?limit=100&fields=id,title,handle,thumbnail,status,*options,*options.values"
        ).catch(() => ({ products: [] })),
        adminCloudFetch<{ customers: AdminCustomerOption[] }>(
          "/admin/customers?limit=100"
        ).catch(() => ({ customers: [] })),
      ])
      setFiles(cloudData.files ?? [])
      setHistory(cloudData.history ?? [])
      setProducts(productData.products ?? [])
      setCustomers(customerData.customers ?? [])
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal memuat Cloud Storage."
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  const productNames = (ids: string[]) =>
    ids.map(
      (id) => products.find((product) => product.id === id)?.title || id
    )

  const customerNames = (ids: string[]) =>
    ids.map((id) => {
      const customer = customers.find((item) => item.id === id)
      return customer ? customerLabel(customer) : id
    })

  const optionValueLabel = (
    productId: string,
    optionId: string,
    valueId: string
  ) => {
    const product = products.find((item) => item.id === productId)
    const option = product?.options?.find((item) => item.id === optionId)
    const value = option?.values?.find((item) => item.id === valueId)
    return [product?.title, option?.title, value?.value]
      .filter(Boolean)
      .join(" / ") || valueId
  }

  const eligibleProductSummary = (file: AdminCloudFile) => {
    const optionLinks = file.option_eligible ?? []
    if (!file.product_eligible.length) return "-"
    return file.product_eligible
      .map((productId) => {
        const product = products.find((item) => item.id === productId)
        const name = product?.title || productId
        const links = optionLinks.filter(
          (link) => link.product_id === productId
        )
        if (!links.length) return `${name} (semua varian)`
        const optionParts = (product?.options ?? [])
          .map((option) => {
            const values = links
              .filter((link) => link.option_id === option.id)
              .map((link) => {
                const value = option.values?.find(
                  (item) => item.id === link.option_value_id
                )
                return value?.value || link.option_value_id
              })
            if (!values.length) return null
            return `${option.title}: ${values.join(", ")}`
          })
          .filter(Boolean)
        return optionParts.length
          ? `${name} (${optionParts.join("; ")})`
          : `${name} (semua varian)`
      })
      .join(", ")
  }

  const formatSnapshot = (snapshot: Record<string, unknown> | null) => {
    if (!snapshot) return "-"
    const parts: string[] = []
    if ("name" in snapshot) parts.push(`name: ${snapshot.name}`)
    if ("version" in snapshot) parts.push(`version: ${snapshot.version}`)
    if ("name_file" in snapshot) parts.push(`name_file: ${snapshot.name_file}`)
    if ("size" in snapshot)
      parts.push(`size: ${formatCloudSize(Number(snapshot.size))}`)
    if ("format" in snapshot) parts.push(`format: ${snapshot.format}`)
    if ("is_active" in snapshot)
      parts.push(`is_active: ${String(snapshot.is_active)}`)
    if (Array.isArray(snapshot.product_eligible))
      parts.push(
        `product_eligible: [${productNames(
          snapshot.product_eligible.map(String)
        ).join(", ")}]`
      )
    if (Array.isArray(snapshot.option_eligible)) {
      const optionSummary = snapshot.option_eligible
        .map((item) => {
          const link = item as Record<string, unknown>
          return optionValueLabel(
            String(link.product_id ?? ""),
            String(link.option_id ?? ""),
            String(link.option_value_id ?? "")
          )
        })
        .filter(Boolean)
      if (optionSummary.length) {
        parts.push(`option_eligible: [${optionSummary.join(", ")}]`)
      }
    }
    if (Array.isArray(snapshot.blocked_user))
      parts.push(
        `blocked_user: [${customerNames(
          snapshot.blocked_user.map(String)
        ).join(", ")}]`
      )
    return parts.join("; ") || JSON.stringify(snapshot)
  }

  const historyFileName = (entry: AdminCloudHistory) => {
    const afterName = entry.after?.name
    const beforeName = entry.before?.name
    if (typeof afterName === "string") return afterName
    if (typeof beforeName === "string") return beforeName
    return files.find((file) => file.id === entry.file_id)?.name || entry.file_id
  }

  const handleToggle = async (file: AdminCloudFile, next: boolean) => {
    setTogglingId(file.id)
    try {
      await adminCloudFetch(`/admin/cloud/files/${file.id}/status`, {
        method: "POST",
        body: JSON.stringify({ is_active: next }),
      })
      toast.success(
        next ? "File diaktifkan." : "File dinonaktifkan."
      )
      await loadData()
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal mengubah status file."
      )
    } finally {
      setTogglingId(null)
    }
  }

  const handleDeleteConfirm = async () => {
    if (!deletingFile) return
    setDeleting(true)
    try {
      await adminCloudFetch(`/admin/cloud/files/${deletingFile.id}`, {
        method: "DELETE",
      })
      toast.success("File dihapus (soft delete) dan diarsipkan.")
      setDeletingFile(null)
      await loadData()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menghapus file.")
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="flex flex-col gap-y-4" data-testid="cloud-storage-page">
      <Container className="divide-y p-0">
        <div className="flex flex-col gap-3 px-6 py-5 md:flex-row md:items-center md:justify-between">
          <div>
            <Heading level="h1">Cloud Storage</Heading>
            <Text size="small" className="text-ui-fg-subtle">
              Penyimpanan file digital produk seperti ZIP source code Bot
              WhatsApp, dengan kontrol akses berbasis order confirmed.
            </Text>
          </div>
          <Button
            variant="primary"
            onClick={() => {
              setEditingFile(null)
              setFormOpen(true)
            }}
            data-testid="cloud-upload-button"
          >
            Upload
          </Button>
        </div>

        <div className="border-b border-ui-border-base px-6 py-3 md:hidden">
          <Text size="small" className="text-ui-fg-subtle">
            Geser tabel ke kiri atau kanan untuk melihat semua kolom.
          </Text>
        </div>

        <div className="overflow-x-auto">
          {loading ? (
            <div className="p-6">
              <Text size="small">Memuat Cloud Storage...</Text>
            </div>
          ) : files.length === 0 ? (
            <div className="p-6">
              <Text size="small" className="text-ui-fg-subtle">
                Belum ada file. Klik Upload untuk menambahkan file digital.
              </Text>
            </div>
          ) : (
            <Table className="min-w-[1280px]" data-testid="cloud-files-table">
              <Table.Header>
                <Table.Row>
                  <Table.HeaderCell className="whitespace-nowrap">name</Table.HeaderCell>
                  <Table.HeaderCell className="whitespace-nowrap">name_file</Table.HeaderCell>
                  <Table.HeaderCell className="whitespace-nowrap">version</Table.HeaderCell>
                  <Table.HeaderCell className="whitespace-nowrap">size</Table.HeaderCell>
                  <Table.HeaderCell className="whitespace-nowrap">format</Table.HeaderCell>
                  <Table.HeaderCell className="whitespace-nowrap">product_eligible</Table.HeaderCell>
                  <Table.HeaderCell className="whitespace-nowrap">upload_at</Table.HeaderCell>
                  <Table.HeaderCell className="whitespace-nowrap">is_active</Table.HeaderCell>
                  <Table.HeaderCell className="whitespace-nowrap">blocked_user</Table.HeaderCell>
                  <Table.HeaderCell className="whitespace-nowrap">Actions</Table.HeaderCell>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {files.map((file) => (
                  <Table.Row key={file.id} data-testid={`cloud-file-row-${file.id}`}>
                    <Table.Cell className="whitespace-nowrap">
                      <Text size="small" className="font-medium whitespace-nowrap">
                        {file.name}
                      </Text>
                    </Table.Cell>
                    <Table.Cell className="whitespace-nowrap">
                      <Text size="small" className="whitespace-nowrap">
                        {file.name_file}
                      </Text>
                    </Table.Cell>
                    <Table.Cell className="whitespace-nowrap">
                      <Text size="small" className="whitespace-nowrap">{file.version}</Text>
                    </Table.Cell>
                    <Table.Cell className="whitespace-nowrap">
                      <Text size="small" className="whitespace-nowrap">{formatCloudSize(file.size)}</Text>
                    </Table.Cell>
                    <Table.Cell className="whitespace-nowrap">
                      <Text size="small" className="uppercase whitespace-nowrap">
                        {file.format}
                      </Text>
                    </Table.Cell>
                    <Table.Cell className="whitespace-nowrap">
                      <Text size="small" className="whitespace-nowrap">
                        {eligibleProductSummary(file)}
                      </Text>
                    </Table.Cell>
                    <Table.Cell className="whitespace-nowrap">
                      <Text size="small" className="whitespace-nowrap">
                        {formatWibDateTime(file.upload_at)}
                      </Text>
                    </Table.Cell>
                    <Table.Cell className="whitespace-nowrap">
                      <Switch
                        checked={file.is_active}
                        disabled={togglingId === file.id}
                        onCheckedChange={(checked) =>
                          handleToggle(file, checked)
                        }
                        data-testid={`cloud-active-toggle-${file.id}`}
                      />
                    </Table.Cell>
                    <Table.Cell className="whitespace-nowrap">
                      <Text size="small" className="whitespace-nowrap">
                        {file.blocked_user.length
                          ? customerNames(file.blocked_user).join(", ")
                          : "-"}
                      </Text>
                    </Table.Cell>
                    <Table.Cell className="whitespace-nowrap">
                      <div className="flex items-center gap-x-1 whitespace-nowrap">
                        <Button
                          size="small"
                          variant="transparent"
                          onClick={() => {
                            setEditingFile(file)
                            setFormOpen(true)
                          }}
                          data-testid={`cloud-edit-${file.id}`}
                        >
                          <Pencil />
                        </Button>
                        <Button
                          size="small"
                          variant="transparent"
                          onClick={() => setDeletingFile(file)}
                          data-testid={`cloud-delete-${file.id}`}
                        >
                          <Trash />
                        </Button>
                      </div>
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table>
          )}
        </div>
      </Container>

      <Container className="divide-y p-0">
        <div className="px-6 py-4">
          <Heading level="h2">Activity History</Heading>
          <Text size="small" className="text-ui-fg-subtle">
            Catatan aktivitas Cloud Storage yang tersimpan di database.
          </Text>
        </div>
        {history.length === 0 ? (
          <div className="p-6">
            <Text size="small" className="text-ui-fg-subtle">
              Belum ada aktivitas.
            </Text>
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <Table data-testid="cloud-history-table">
                <Table.Header>
                  <Table.Row>
                    <Table.HeaderCell>Waktu</Table.HeaderCell>
                    <Table.HeaderCell>Admin</Table.HeaderCell>
                    <Table.HeaderCell>Aktivitas</Table.HeaderCell>
                    <Table.HeaderCell>Data</Table.HeaderCell>
                    <Table.HeaderCell>Sebelum</Table.HeaderCell>
                    <Table.HeaderCell>Sesudah</Table.HeaderCell>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {history.map((entry) => (
                    <Table.Row key={entry.id}>
                      <Table.Cell>
                        <Text size="small" className="whitespace-nowrap">
                          {formatWibDateTime(entry.created_at)}
                        </Text>
                      </Table.Cell>
                      <Table.Cell>
                        <Text size="small">
                          {entry.actor_name || entry.actor_id || "-"}
                        </Text>
                      </Table.Cell>
                      <Table.Cell>
                        <Badge color={actionColor(entry.action)} size="small">
                          {actionLabel(entry.action)}
                        </Badge>
                      </Table.Cell>
                      <Table.Cell>
                        <Text size="small" className="font-medium">
                          {historyFileName(entry)}
                        </Text>
                      </Table.Cell>
                      <Table.Cell>
                        <Text size="small" className="break-words">
                          {formatSnapshot(entry.before)}
                        </Text>
                      </Table.Cell>
                      <Table.Cell>
                        <Text size="small" className="break-words">
                          {formatSnapshot(entry.after)}
                        </Text>
                      </Table.Cell>
                    </Table.Row>
                  ))}
                </Table.Body>
              </Table>
            </div>

            <div className="flex flex-col divide-y md:hidden" data-testid="cloud-history-mobile-list">
              {history.map((entry) => (
                <div
                  key={entry.id}
                  className="flex flex-col gap-2 px-4 py-3"
                  data-testid={`cloud-history-mobile-item-${entry.id}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge color={actionColor(entry.action)} size="small">
                      {actionLabel(entry.action)}
                    </Badge>
                    <Button
                      type="button"
                      size="small"
                      variant="secondary"
                      onClick={() => setSelectedHistory(entry)}
                      data-testid="history-view-button"
                    >
                      View
                    </Button>
                  </div>
                  <Text size="small" className="font-medium break-words">
                    {historyFileName(entry)}
                  </Text>
                  <Text size="small" className="text-ui-fg-subtle break-words">
                    {entry.actor_name || entry.actor_id || "-"} ·{" "}
                    {formatWibDateTime(entry.created_at)}
                  </Text>
                </div>
              ))}
            </div>
          </>
        )}
      </Container>

      {selectedHistory && (
        <FocusModal
          open
          onOpenChange={(open) => {
            if (!open) setSelectedHistory(null)
          }}
        >
          <FocusModal.Content>
            <FocusModal.Header>
              <FocusModal.Title>Detail Activity History</FocusModal.Title>
            </FocusModal.Header>
            <FocusModal.Body className="flex flex-col gap-y-4 overflow-y-auto p-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <Text size="small" className="text-ui-fg-subtle">
                    Waktu
                  </Text>
                  <Text size="small" className="break-words">
                    {formatWibDateTime(selectedHistory.created_at)}
                  </Text>
                </div>
                <div>
                  <Text size="small" className="text-ui-fg-subtle">
                    Admin
                  </Text>
                  <Text size="small" className="break-words">
                    {selectedHistory.actor_name ||
                      selectedHistory.actor_id ||
                      "-"}
                  </Text>
                </div>
                <div>
                  <Text size="small" className="text-ui-fg-subtle">
                    Aktivitas
                  </Text>
                  <Badge
                    color={actionColor(selectedHistory.action)}
                    size="small"
                  >
                    {actionLabel(selectedHistory.action)}
                  </Badge>
                </div>
                <div>
                  <Text size="small" className="text-ui-fg-subtle">
                    Data
                  </Text>
                  <Text size="small" className="break-words">
                    {historyFileName(selectedHistory)}
                  </Text>
                </div>
              </div>
              <div>
                <Text size="small" className="mb-1 font-medium">
                  Sebelum
                </Text>
                <Text
                  size="small"
                  className="whitespace-pre-wrap break-words rounded-md bg-ui-bg-subtle p-3 text-ui-fg-subtle"
                  data-testid="history-before-detail"
                >
                  {formatSnapshot(selectedHistory.before)
                    .split("; ")
                    .join("\n")}
                </Text>
              </div>
              <div>
                <Text size="small" className="mb-1 font-medium">
                  Sesudah
                </Text>
                <Text
                  size="small"
                  className="whitespace-pre-wrap break-words rounded-md bg-ui-bg-subtle p-3 text-ui-fg-subtle"
                  data-testid="history-after-detail"
                >
                  {formatSnapshot(selectedHistory.after)
                    .split("; ")
                    .join("\n")}
                </Text>
              </div>
            </FocusModal.Body>
            <FocusModal.Footer>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setSelectedHistory(null)}
                data-testid="history-detail-close"
              >
                Close
              </Button>
            </FocusModal.Footer>
          </FocusModal.Content>
        </FocusModal>
      )}

      {formOpen && (
        <FileFormModal
          mode={editingFile ? "edit" : "create"}
          file={editingFile}
          products={products}
          customers={customers}
          onClose={() => {
            setFormOpen(false)
            setEditingFile(null)
          }}
          onSaved={loadData}
        />
      )}

      <Prompt
        open={!!deletingFile}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeletingFile(null)
        }}
      >
        <Prompt.Content>
          <Prompt.Header>
            <Prompt.Title>Hapus file cloud?</Prompt.Title>
            <Prompt.Description>
              {deletingFile?.name} akan di-soft delete dan diarsipkan. Customer
              tidak lagi dapat mengakses file ini, tetapi riwayat aktivitas dan
              data order tetap aman.
            </Prompt.Description>
          </Prompt.Header>
          <Prompt.Footer>
            <Prompt.Cancel disabled={deleting}>Batal</Prompt.Cancel>
            <Prompt.Action
              onClick={handleDeleteConfirm}
              disabled={deleting}
              data-testid="confirm-delete-cloud-file"
            >
              Hapus
            </Prompt.Action>
          </Prompt.Footer>
        </Prompt.Content>
      </Prompt>
    </div>
  )
}

export const config = defineRouteConfig({
  label: "Cloud Storage",
  icon: CloudSolid,
})

export default CloudStoragePage
