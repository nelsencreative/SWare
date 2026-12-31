import {
  Button,
  FocusModal,
  Input,
  Label,
  Switch,
  Text,
  toast,
} from "@medusajs/ui"
import { useState } from "react"
import {
  formatCloudSize,
  type AdminCloudFile,
  type AdminCloudOptionLink,
  type AdminCustomerOption,
  type AdminProductOption,
  uploadCloudFileWithProgress,
  validateCloudFileClient,
} from "../../lib/cloud-api"
import CloudFileUpload from "./cloud-file-upload"
import EligibleProductWizard from "./eligible-product-wizard"
import EntitySelectorModal, {
  type EntitySelectorItem,
} from "./entity-selector-modal"

type FileFormModalProps = {
  mode: "create" | "edit"
  file?: AdminCloudFile | null
  products: AdminProductOption[]
  customers: AdminCustomerOption[]
  onClose: () => void
  onSaved: () => Promise<void> | void
}

const customerName = (customer: AdminCustomerOption) => {
  const name = [customer.first_name, customer.last_name]
    .filter(Boolean)
    .join(" ")
    .trim()
  return name || customer.email
}

const FileFormModal = ({
  mode,
  file,
  products,
  customers,
  onClose,
  onSaved,
}: FileFormModalProps) => {
  const [name, setName] = useState(file?.name ?? "")
  const [version, setVersion] = useState(file?.version ?? "")
  const [isActive, setIsActive] = useState(file?.is_active ?? true)
  const [productIds, setProductIds] = useState<string[]>(
    file?.product_eligible ?? []
  )
  const [optionLinks, setOptionLinks] = useState<AdminCloudOptionLink[]>(
    file?.option_eligible ?? []
  )
  const [blockedIds, setBlockedIds] = useState<string[]>(
    file?.blocked_user ?? []
  )
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [progress, setProgress] = useState(0)
  const [productWizardOpen, setProductWizardOpen] = useState(false)
  const [customerModalOpen, setCustomerModalOpen] = useState(false)

  const customerItems: EntitySelectorItem[] = customers.map((customer) => ({
    id: customer.id,
    title: customerName(customer),
    subtitle: customer.email,
  }))

  const eligibilitySummary = productIds.map((productId) => {
    const product = products.find((item) => item.id === productId)
    if (!product) return productId
    const links = optionLinks.filter(
      (link) => link.product_id === productId
    )
    if (!links.length) {
      return `${product.title} (semua varian)`
    }
    const optionParts = (product.options ?? [])
      .map((option) => {
        const selectedValues = (option.values ?? [])
          .filter((value) =>
            links.some(
              (link) =>
                link.option_id === option.id &&
                link.option_value_id === value.id
            )
          )
          .map((value) => value.value)
        if (!selectedValues.length) return null
        return `${option.title}: ${selectedValues.join(", ")}`
      })
      .filter(Boolean)
    return optionParts.length
      ? `${product.title} (${optionParts.join("; ")})`
      : `${product.title} (semua varian)`
  })

  const blockedNames = blockedIds.map((id) => {
    const customer = customers.find((item) => item.id === id)
    return customer ? customerName(customer) : id
  })

  const handleFile = (nextFile?: File | null) => {
    if (!nextFile) {
      setSelectedFile(null)
      return
    }
    const validation = validateCloudFileClient(nextFile)
    if (validation) {
      setFormError(validation)
      setSelectedFile(null)
      return
    }
    setFormError(null)
    setSelectedFile(nextFile)
  }

  const handleSubmit = async () => {
    if (!name.trim()) {
      setFormError("Nama file wajib diisi.")
      return
    }
    if (!version.trim()) {
      setFormError("Versi file wajib diisi.")
      return
    }
    if (!productIds.length) {
      setFormError("Pilih minimal satu produk yang berhak mengakses file.")
      return
    }
    if (mode === "create" && !selectedFile) {
      setFormError("File wajib dipilih.")
      return
    }
    if (selectedFile) {
      const validation = validateCloudFileClient(selectedFile)
      if (validation) {
        setFormError(validation)
        return
      }
    }

    setFormError(null)
    setSaving(true)
    setProgress(0)

    const formData = new FormData()
    formData.append("name", name.trim())
    formData.append("version", version.trim())
    formData.append("is_active", String(isActive))
    formData.append("product_eligible", JSON.stringify(productIds))
    formData.append(
      "option_eligible",
      JSON.stringify(
        optionLinks.filter((link) => productIds.includes(link.product_id))
      )
    )
    formData.append("blocked_user", JSON.stringify(blockedIds))
    if (selectedFile) {
      formData.append("file", selectedFile, selectedFile.name)
    }

    try {
      const url =
        mode === "edit" && file
          ? `/admin/cloud/files/${file.id}`
          : "/admin/cloud/files"
      await uploadCloudFileWithProgress(url, formData, setProgress)
      toast.success(
        mode === "edit" ? "Cloud file diperbarui." : "Cloud file diunggah."
      )
      await onSaved()
      onClose()
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Gagal menyimpan file."
      setFormError(message)
      toast.error(message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <FocusModal
        open
        onOpenChange={(open) => {
          if (!open && !saving) onClose()
        }}
      >
        <FocusModal.Content>
          <FocusModal.Header>
            <FocusModal.Title>
              {mode === "edit" ? "Edit Cloud File" : "Upload Cloud File"}
            </FocusModal.Title>
          </FocusModal.Header>
          <FocusModal.Body className="flex flex-col gap-y-5 overflow-y-auto p-6">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="flex flex-col gap-y-2">
                <Label htmlFor="cloud-name" className="font-medium">
                  Name *
                </Label>
                <Input
                  id="cloud-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Contoh: Script Bot WhatsApp V2"
                />
              </div>
              <div className="flex flex-col gap-y-2">
                <Label htmlFor="cloud-version" className="font-medium">
                  Version *
                </Label>
                <Input
                  id="cloud-version"
                  value={version}
                  onChange={(event) => setVersion(event.target.value)}
                  placeholder="Contoh: 1.0.0"
                />
              </div>
            </div>

            <div className="flex flex-col gap-y-2">
              <Label className="font-medium">Eligible Products *</Label>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setProductWizardOpen(true)}
                data-testid="select-eligible-products-button"
              >
                Atur Eligible Product ({productIds.length} produk)
              </Button>
              {eligibilitySummary.length ? (
                <div
                  className="flex flex-col gap-y-1 rounded-md border border-ui-border-base bg-ui-bg-subtle p-3"
                  data-testid="eligible-product-summary"
                >
                  {eligibilitySummary.map((summary) => (
                    <Text
                      key={summary}
                      size="small"
                      className="text-ui-fg-subtle break-words"
                    >
                      {summary}
                    </Text>
                  ))}
                </div>
              ) : (
                <Text size="small" className="text-ui-fg-subtle">
                  Belum ada produk dipilih.
                </Text>
              )}
            </div>

            <div className="flex flex-col gap-y-2">
              <Label className="font-medium">Blocked Users</Label>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setCustomerModalOpen(true)}
                data-testid="select-blocked-users-button"
              >
                Pilih Customer ({blockedIds.length})
              </Button>
              <Text size="small" className="text-ui-fg-subtle">
                {blockedNames.length
                  ? blockedNames.join(", ")
                  : "Tidak ada customer diblokir."}
              </Text>
            </div>

            <div className="flex items-center gap-x-3">
              <Switch
                checked={isActive}
                onCheckedChange={setIsActive}
                id="cloud-active"
              />
              <Label htmlFor="cloud-active" className="font-medium">
                Active {isActive ? "ON" : "OFF"}
              </Label>
            </div>

            <div className="flex flex-col gap-y-2">
              <Label className="font-medium">
                File {mode === "create" ? "*" : "(opsional, unggah ulang)"}
              </Label>
              <CloudFileUpload
                existingFile={
                  file
                    ? {
                        name_file: file.name_file,
                        size: file.size,
                        format: file.format,
                      }
                    : null
                }
                selectedFile={selectedFile}
                onFileChange={handleFile}
                onError={(message) => setFormError(message)}
                disabled={saving}
              />
              {file && !selectedFile && (
                <Text size="small" className="text-ui-fg-subtle">
                  File saat ini: {formatCloudSize(file.size)} ·{" "}
                  {file.format.toUpperCase()}
                </Text>
              )}
            </div>

            {saving && progress > 0 && (
              <div className="flex flex-col gap-y-1">
                <Text size="small" className="text-ui-fg-subtle">
                  Uploading... {progress}%
                </Text>
                <div className="h-2 w-full overflow-hidden rounded-full bg-ui-bg-subtle">
                  <div
                    className="h-full bg-ui-bg-interactive transition-all"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}

            {formError && (
              <Text
                size="small"
                className="text-ui-fg-error"
                data-testid="cloud-form-error"
              >
                {formError}
              </Text>
            )}
          </FocusModal.Body>
          <FocusModal.Footer>
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={handleSubmit}
              isLoading={saving}
              data-testid="cloud-form-submit-button"
            >
              {mode === "edit" ? "Save Changes" : "Upload"}
            </Button>
          </FocusModal.Footer>
        </FocusModal.Content>
      </FocusModal>

      {productWizardOpen && (
        <EligibleProductWizard
          open={productWizardOpen}
          onOpenChange={setProductWizardOpen}
          products={products}
          selectedProductIds={productIds}
          selectedOptionLinks={optionLinks}
          onConfirm={({ productIds: nextIds, optionLinks: nextLinks }) => {
            setProductIds(nextIds)
            setOptionLinks(nextLinks)
            setFormError(null)
          }}
        />
      )}

      {customerModalOpen && (
        <EntitySelectorModal
          key={`customers-${customerModalOpen}`}
          open={customerModalOpen}
          onOpenChange={setCustomerModalOpen}
          title="Pilih Blocked Users"
          description="Customer yang dipilih tidak dapat mengakses file ini."
          items={customerItems}
          selectedIds={blockedIds}
          onConfirm={setBlockedIds}
          emptyText="Belum ada customer."
        />
      )}
    </>
  )
}

export default FileFormModal
