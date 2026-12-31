"use client"

import {
  Button,
  FocusModal,
  Input,
  Label,
  Switch,
  Text,
  Textarea,
  toast,
} from "@medusajs/ui"
import { useState } from "react"
import {
  HUB_STATUS_OPTIONS,
  MAX_HUB_ICON_SIZE,
  MAX_HUB_IMAGE_SIZE,
  uploadHubWithProgress,
  validateHubImageFile,
  type AdminHubProject,
} from "../../lib/hub-api"
import HubImageUpload from "./hub-image-upload"

type HubProjectFormModalProps = {
  mode: "create" | "edit"
  project?: AdminHubProject | null
  onClose: () => void
  onSaved: () => Promise<void> | void
}

const HubProjectFormModal = ({
  mode,
  project,
  onClose,
  onSaved,
}: HubProjectFormModalProps) => {
  const [name, setName] = useState(project?.name ?? "")
  const [slug, setSlug] = useState(project?.slug ?? "")
  const [tagline, setTagline] = useState(project?.tagline ?? "")
  const [description, setDescription] = useState(project?.description ?? "")
  const [status, setStatus] = useState(project?.status ?? "In Development")
  const [platform, setPlatform] = useState(project?.platform ?? "")
  const [releaseLabel, setReleaseLabel] = useState(project?.release_label ?? "")
  const [releaseDate, setReleaseDate] = useState(
    project?.release_date ? project.release_date.slice(0, 10) : ""
  )
  const [linkUrl, setLinkUrl] = useState(project?.link_url ?? "")
  const [linkName, setLinkName] = useState(project?.link_name ?? "")
  const [features, setFeatures] = useState((project?.features ?? []).join("\n"))
  const [sortOrder, setSortOrder] = useState(String(project?.sort_order ?? 0))
  const [isActive, setIsActive] = useState(project?.is_active ?? true)
  const [removeIcon, setRemoveIcon] = useState(false)
  const [removeImageIds, setRemoveImageIds] = useState<string[]>([])
  const [iconFiles, setIconFiles] = useState<File[]>([])
  const [imageFiles, setImageFiles] = useState<File[]>([])
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [progress, setProgress] = useState(0)

  const toSlug = (value: string) =>
    value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")

  const handleNameChange = (value: string) => {
    const previousAuto = toSlug(name)
    if (!slug || slug === previousAuto || mode === "create") {
      setSlug(toSlug(value))
    }
    setName(value)
  }

  const handleIconChange = (files: File[]) => {
    const file = files[0]
    if (!file) {
      setIconFiles([])
      return
    }
    const validation = validateHubImageFile(file, MAX_HUB_ICON_SIZE)
    if (validation) {
      setError(validation)
      return
    }
    setError(null)
    setRemoveIcon(false)
    setIconFiles([file])
  }

  const handleImagesChange = (files: File[]) => {
    for (const file of files) {
      const validation = validateHubImageFile(file, MAX_HUB_IMAGE_SIZE)
      if (validation) {
        setError(validation)
        return
      }
    }
    setError(null)
    setImageFiles(files)
  }

  const handleSubmit = async () => {
    if (!name.trim()) {
      setError("Nama projek wajib diisi.")
      return
    }
    setError(null)
    setSaving(true)
    setProgress(0)

    const formData = new FormData()
    formData.append("name", name.trim())
    formData.append("slug", slug.trim())
    formData.append("tagline", tagline.trim())
    formData.append("description", description.trim())
    formData.append("status", status)
    formData.append("platform", platform.trim())
    formData.append("release_label", releaseLabel.trim())
    formData.append("release_date", releaseDate)
    formData.append("link_url", linkUrl.trim())
    formData.append("link_name", linkName.trim())
    formData.append("features", JSON.stringify(features.split("\n").map((line) => line.trim()).filter(Boolean)))
    formData.append("sort_order", sortOrder)
    formData.append("is_active", String(isActive))
    formData.append("remove_icon", String(removeIcon))
    formData.append("remove_image_ids", JSON.stringify(removeImageIds))

    if (iconFiles[0]) formData.append("icon", iconFiles[0], iconFiles[0].name)
    imageFiles.forEach((file) => formData.append("images", file, file.name))

    try {
      const url =
        mode === "edit" && project
          ? `/admin/hub/projects/${project.id}`
          : "/admin/hub/projects"
      await uploadHubWithProgress(url, formData, setProgress)
      toast.success(
        mode === "edit" ? "Projek SWare Hub diperbarui." : "Projek SWare Hub dibuat."
      )
      await onSaved()
      onClose()
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal menyimpan projek."
      setError(message)
      toast.error(message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <FocusModal
      open
      onOpenChange={(open) => {
        if (!open && !saving) onClose()
      }}
    >
      <FocusModal.Content>
        <FocusModal.Header>
          <FocusModal.Title>
            {mode === "edit" ? "Edit Projek SWare Hub" : "Tambah Projek SWare Hub"}
          </FocusModal.Title>
        </FocusModal.Header>
        <FocusModal.Body className="flex flex-col gap-y-5 overflow-y-auto p-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="flex flex-col gap-y-2">
              <Label htmlFor="hub-name" className="font-medium">
                Nama projek *
              </Label>
              <Input
                id="hub-name"
                value={name}
                onChange={(event) => handleNameChange(event.target.value)}
                placeholder="Contoh: SKey"
              />
            </div>
            <div className="flex flex-col gap-y-2">
              <Label htmlFor="hub-slug" className="font-medium">
                Slug URL
              </Label>
              <Input
                id="hub-slug"
                value={slug}
                onChange={(event) => setSlug(event.target.value)}
                placeholder="contoh: skey"
              />
              <Text size="small" className="text-ui-fg-subtle">
                Menentukan URL halaman detail: /hub/&lt;slug&gt;.
              </Text>
            </div>
          </div>

          <div className="flex flex-col gap-y-2">
            <Label htmlFor="hub-tagline" className="font-medium">
              Tagline
            </Label>
            <Input
              id="hub-tagline"
              value={tagline}
              onChange={(event) => setTagline(event.target.value)}
              placeholder="Ringkasan satu baris."
            />
          </div>

          <div className="flex flex-col gap-y-2">
            <Label htmlFor="hub-description" className="font-medium">
              Deskripsi
            </Label>
            <Textarea
              id="hub-description"
              rows={5}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Penjelasan lengkap projek."
            />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="flex flex-col gap-y-2">
              <Label htmlFor="hub-status" className="font-medium">
                Status
              </Label>
              <select
                id="hub-status"
                value={status}
                onChange={(event) => setStatus(event.target.value)}
                className="h-8 w-full rounded-md border border-ui-border-base bg-ui-bg-field px-2 text-sm outline-none focus:border-ui-border-interactive"
              >
                {HUB_STATUS_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-y-2">
              <Label htmlFor="hub-platform" className="font-medium">
                Platform
              </Label>
              <Input
                id="hub-platform"
                value={platform}
                onChange={(event) => setPlatform(event.target.value)}
                placeholder="Contoh: Android / Web / Windows"
              />
            </div>
            <div className="flex flex-col gap-y-2">
              <Label htmlFor="hub-release-label" className="font-medium">
                Label rilis
              </Label>
              <Input
                id="hub-release-label"
                value={releaseLabel}
                onChange={(event) => setReleaseLabel(event.target.value)}
                placeholder="Contoh: Segera hadir awal 2027"
              />
            </div>
            <div className="flex flex-col gap-y-2">
              <Label htmlFor="hub-release-date" className="font-medium">
                Tanggal rilis / dibuat
              </Label>
              <Input
                id="hub-release-date"
                type="date"
                value={releaseDate}
                onChange={(event) => setReleaseDate(event.target.value)}
              />
            </div>
            <div className="flex flex-col gap-y-2">
              <Label htmlFor="hub-link-url" className="font-medium">
                Tautan (URL)
              </Label>
              <Input
                id="hub-link-url"
                value={linkUrl}
                onChange={(event) => setLinkUrl(event.target.value)}
                placeholder="https://..."
              />
            </div>
            <div className="flex flex-col gap-y-2">
              <Label htmlFor="hub-link-name" className="font-medium">
                Nama tombol link
              </Label>
              <Input
                id="hub-link-name"
                value={linkName}
                onChange={(event) => setLinkName(event.target.value)}
                placeholder="Contoh: SKey"
              />
              <Text size="small" className="text-ui-fg-subtle">
                Tombol akan tampil sebagai &quot;Go to {linkName || name || "{name}"}&quot;.
              </Text>
            </div>
            <div className="flex flex-col gap-y-2">
              <Label htmlFor="hub-sort" className="font-medium">
                Urutan tampil
              </Label>
              <Input
                id="hub-sort"
                type="number"
                value={sortOrder}
                onChange={(event) => setSortOrder(event.target.value)}
              />
            </div>
            <div className="flex items-center gap-x-3 pt-6">
              <Switch
                checked={isActive}
                onCheckedChange={setIsActive}
                id="hub-active"
              />
              <Label htmlFor="hub-active" className="font-medium">
                Tampilkan di storefront {isActive ? "ON" : "OFF"}
              </Label>
            </div>
          </div>

          <div className="flex flex-col gap-y-2">
            <Label htmlFor="hub-features" className="font-medium">
              Fitur (satu per baris)
            </Label>
            <Textarea
              id="hub-features"
              rows={6}
              value={features}
              onChange={(event) => setFeatures(event.target.value)}
              placeholder={"Free credit harian\nAsisten AI\nMulti platform"}
            />
          </div>

          <div className="flex flex-col gap-y-2">
            <Label className="font-medium">Icon aplikasi (PNG/JPG, 1:1)</Label>
            <HubImageUpload
              label="Upload icon"
              hint="Drag & drop atau klik untuk memilih icon. Maksimal 5 MB. PNG, JPG, JPEG, atau WEBP."
              selectedFiles={iconFiles}
              onFilesChange={handleIconChange}
              onError={setError}
              disabled={saving}
              existingPreviewUrl={removeIcon ? null : project?.icon_url ?? null}
              existingLabel={project?.icon_file_name ?? null}
              testId="hub-icon-dropzone"
            />
            {project?.icon_url && (
              <div className="flex items-center gap-x-3">
                <Switch
                  checked={removeIcon}
                  onCheckedChange={setRemoveIcon}
                  id="hub-remove-icon"
                  disabled={saving}
                />
                <Label htmlFor="hub-remove-icon" className="font-medium">
                  Hapus icon saat ini
                </Label>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-y-2">
            <Label className="font-medium">Image preview (bisa lebih dari satu)</Label>
            <HubImageUpload
              label="Upload image preview"
              hint="Drag & drop atau klik untuk memilih gambar. Maksimal 10 MB per gambar."
              multiple
              selectedFiles={imageFiles}
              onFilesChange={handleImagesChange}
              onError={setError}
              disabled={saving}
              testId="hub-images-dropzone"
            />
            {!!project?.images.length && (
              <div className="flex flex-col gap-y-2">
                <Text size="small" className="text-ui-fg-subtle">
                  Image tersimpan (klik X untuk menghapus saat menyimpan):
                </Text>
                <div className="flex flex-wrap gap-3">
                  {project.images.map((image) => {
                    const removed = removeImageIds.includes(image.id)
                    return (
                      <div
                        key={image.id}
                        className={`relative w-28 overflow-hidden rounded-md border border-ui-border-base bg-ui-bg-subtle ${
                          removed ? "opacity-40" : ""
                        }`}
                      >
                        <img
                          src={image.url}
                          alt={image.file_name}
                          className="h-20 w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setRemoveImageIds((current) =>
                              removed
                                ? current.filter((id) => id !== image.id)
                                : [...current, image.id]
                            )
                          }
                          className="w-full bg-ui-bg-component px-2 py-1 text-left text-xs text-ui-fg-subtle hover:text-ui-fg-base"
                        >
                          {removed ? "Batalkan hapus" : "Hapus"}
                        </button>
                      </div>
                    )
                  })}
                </div>
              </div>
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

          {error && (
            <Text size="small" className="text-ui-fg-error" data-testid="hub-form-error">
              {error}
            </Text>
          )}
        </FocusModal.Body>
        <FocusModal.Footer>
          <Button type="button" variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="primary"
            onClick={handleSubmit}
            isLoading={saving}
            data-testid="hub-form-submit-button"
          >
            {mode === "edit" ? "Save Changes" : "Create"}
          </Button>
        </FocusModal.Footer>
      </FocusModal.Content>
    </FocusModal>
  )
}

export default HubProjectFormModal
