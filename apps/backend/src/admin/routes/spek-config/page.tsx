"use client"

import { CircleSliders, Pencil, Plus, Trash } from "@medusajs/icons"
import { defineRouteConfig } from "@medusajs/admin-sdk"
import {
  Badge,
  Button,
  Heading,
  IconButton,
  Input,
  Label,
  Text,
  Textarea,
  toast,
} from "@medusajs/ui"
import { useCallback, useEffect, useState } from "react"
import {
  createSNodePreset,
  deleteSNodePreset,
  listSNodePresets,
  updateSNodePreset,
  type SNodePreset,
  type SNodePresetInput,
} from "../../lib/snode-api"

type PresetFormState = {
  name: string
  description: string
  memory: string
  cpu: string
  disk: string
  swap: string
  io: string
  threads: string
  allocation_limit: string
  backup_limit: string
  database_limit: string
}

const emptyForm: PresetFormState = {
  name: "",
  description: "",
  memory: "1024",
  cpu: "100",
  disk: "5120",
  swap: "0",
  io: "500",
  threads: "",
  allocation_limit: "1",
  backup_limit: "0",
  database_limit: "0",
}

const formFromPreset = (preset: SNodePreset): PresetFormState => ({
  name: preset.name,
  description: preset.description ?? "",
  memory: String(preset.memory),
  cpu: String(preset.cpu),
  disk: String(preset.disk),
  swap: String(preset.swap),
  io: String(preset.io),
  threads: preset.threads ?? "",
  allocation_limit: String(preset.allocation_limit),
  backup_limit: String(preset.backup_limit),
  database_limit: String(preset.database_limit),
})

const toPayload = (form: PresetFormState): SNodePresetInput => ({
  name: form.name.trim(),
  description: form.description.trim(),
  memory: Number(form.memory),
  cpu: Number(form.cpu),
  disk: Number(form.disk),
  swap: Number(form.swap || 0),
  io: Number(form.io || 500),
  threads: form.threads.trim(),
  allocation_limit: Number(form.allocation_limit || 0),
  backup_limit: Number(form.backup_limit || 0),
  database_limit: Number(form.database_limit || 0),
})

const toMb = (mb: number) => {
  if (mb >= 1024) {
    const gb = mb / 1024
    return `${Number.isInteger(gb) ? gb : gb.toFixed(1)} GB`
  }
  return `${mb} MB`
}

const formatSpecs = (preset: SNodePreset) => [
  { label: "Memory", value: toMb(preset.memory) },
  { label: "CPU", value: `${preset.cpu}%` },
  { label: "Disk", value: toMb(preset.disk) },
  { label: "Swap", value: preset.swap < 0 ? "Unlimited" : toMb(preset.swap) },
  { label: "IO", value: String(preset.io) },
  { label: "Threads", value: preset.threads || "Auto" },
  { label: "Allocations", value: String(preset.allocation_limit) },
  { label: "Backups", value: String(preset.backup_limit) },
  { label: "Databases", value: String(preset.database_limit) },
]

const SpekConfigPage = () => {
  const [presets, setPresets] = useState<SNodePreset[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<PresetFormState>(emptyForm)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const loaded = await listSNodePresets()
      setPresets(loaded)
      setError(null)
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal memuat preset."
      setError(message)
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const openCreate = () => {
    setEditingId(null)
    setForm(emptyForm)
    setFormOpen(true)
  }

  const openEdit = (preset: SNodePreset) => {
    setEditingId(preset.id)
    setForm(formFromPreset(preset))
    setFormOpen(true)
  }

  const closeForm = () => {
    setFormOpen(false)
    setEditingId(null)
    setForm(emptyForm)
  }

  const handleSave = async () => {
    const payload = toPayload(form)
    if (!payload.name) {
      toast.error("Nama preset wajib diisi.")
      return
    }
    if (!Number.isFinite(payload.memory) || payload.memory < 0) {
      toast.error("Memory harus angka 0 atau lebih (MB).")
      return
    }
    if (!Number.isFinite(payload.cpu) || payload.cpu < 0) {
      toast.error("CPU harus angka 0 atau lebih (%).")
      return
    }
    if (!Number.isFinite(payload.disk) || payload.disk < 0) {
      toast.error("Disk harus angka 0 atau lebih (MB).")
      return
    }

    setSaving(true)
    try {
      if (editingId) {
        await updateSNodePreset(editingId, payload)
        toast.success("Preset diperbarui.")
      } else {
        await createSNodePreset(payload)
        toast.success("Preset dibuat.")
      }
      closeForm()
      await load()
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal menyimpan preset."
      toast.error(message)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (preset: SNodePreset) => {
    if (!window.confirm(`Hapus preset "${preset.name}"?`)) return
    try {
      await deleteSNodePreset(preset.id)
      toast.success("Preset dihapus.")
      await load()
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal menghapus preset."
      )
    }
  }

  return (
    <div className="flex flex-col gap-y-4" data-testid="spek-config-page">
      <div className="flex flex-col gap-3 rounded-lg border border-ui-border-base bg-ui-bg-base px-6 py-5 shadow-elevation-card-rest md:flex-row md:items-center md:justify-between">
        <div>
          <Heading level="h1">Spek Config</Heading>
          <Text size="small" className="text-ui-fg-subtle">
            Preset spesifikasi server (memory, CPU, disk, dan lainnya) yang
            dipakai saat membuat server SNode dalam satu klik.
          </Text>
        </div>
        <Button
          type="button"
          variant="primary"
          onClick={openCreate}
          data-testid="preset-add-button"
        >
          <Plus />
          Tambah Preset
        </Button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/40 bg-red-500/5 px-4 py-3">
          <Text size="small" className="text-ui-fg-error">
            {error}
          </Text>
        </div>
      )}

      {formOpen && (
        <div
          className="flex flex-col gap-y-4 rounded-lg border border-ui-border-base bg-ui-bg-base p-5 shadow-elevation-card-rest"
          data-testid="preset-form"
        >
          <div className="flex items-center justify-between gap-2 border-b border-ui-border-base pb-3">
            <div>
              <Text size="small" weight="plus" className="block">
                {editingId ? "Edit Preset" : "Preset Baru"}
              </Text>
              <Text size="small" className="text-ui-fg-subtle">
                1 GB = 1024 MB. Nilai 0 berarti tanpa batas di SNode.
              </Text>
            </div>
            <Badge color="blue" size="small">
              Spek Config
            </Badge>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="flex flex-col gap-y-2">
              <Label htmlFor="preset-name" className="font-medium">
                Nama Preset
              </Label>
              <Input
                id="preset-name"
                value={form.name}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    name: event.target.value,
                  }))
                }
                placeholder="Contoh: Starter Node 1GB"
                disabled={saving}
                data-testid="preset-name-input"
              />
            </div>
            <div className="flex flex-col gap-y-2">
              <Label htmlFor="preset-description" className="font-medium">
                Deskripsi (opsional)
              </Label>
              <Textarea
                id="preset-description"
                rows={2}
                value={form.description}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    description: event.target.value,
                  }))
                }
                placeholder="Catatan singkat preset ini"
                disabled={saving}
                data-testid="preset-description-input"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {(
              [
                { key: "memory", label: "Memory (MB)", testId: "preset-memory-input" },
                { key: "cpu", label: "CPU (%)", testId: "preset-cpu-input" },
                { key: "disk", label: "Disk Space (MB)", testId: "preset-disk-input" },
                { key: "swap", label: "Swap (MB)", testId: "preset-swap-input" },
                { key: "io", label: "IO Weight", testId: "preset-io-input" },
                { key: "threads", label: "CPU Threads (opsional)", testId: "preset-threads-input" },
                { key: "allocation_limit", label: "Allocation Limit", testId: "preset-allocation-limit-input" },
                { key: "backup_limit", label: "Backup Limit", testId: "preset-backup-limit-input" },
                { key: "database_limit", label: "Database Limit", testId: "preset-database-limit-input" },
              ] as const
            ).map((field) => (
              <div key={field.key} className="flex flex-col gap-y-2">
                <Label
                  htmlFor={`preset-${field.key}`}
                  className="font-medium"
                >
                  {field.label}
                </Label>
                <Input
                  id={`preset-${field.key}`}
                  type={field.key === "threads" ? "text" : "number"}
                  min={field.key === "threads" ? undefined : 0}
                  value={form[field.key]}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      [field.key]: event.target.value,
                    }))
                  }
                  placeholder={field.key === "threads" ? "contoh: 0-2" : undefined}
                  disabled={saving}
                  data-testid={field.testId}
                />
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-ui-border-base pt-3">
            <Button
              type="button"
              variant="secondary"
              onClick={closeForm}
              disabled={saving}
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={handleSave}
              isLoading={saving}
              data-testid="preset-save-button"
            >
              Simpan Preset
            </Button>
          </div>
        </div>
      )}

      <div
        className="flex flex-col gap-y-3 rounded-lg border border-ui-border-base bg-ui-bg-base p-5 shadow-elevation-card-rest"
        data-testid="preset-list"
      >
        <div className="flex items-center justify-between gap-2 border-b border-ui-border-base pb-3">
          <div>
            <Text size="small" weight="plus" className="block">
              Daftar Preset
            </Text>
            <Text size="small" className="text-ui-fg-subtle">
              Preset tersedia untuk SNode Server.
            </Text>
          </div>
          <Badge size="small" color="grey">
            {presets.length} preset
          </Badge>
        </div>

        {loading ? (
          <Text size="small" className="text-ui-fg-subtle">
            Memuat preset...
          </Text>
        ) : presets.length === 0 ? (
          <div className="flex flex-col items-start gap-2 rounded-lg border border-dashed border-ui-border-base px-4 py-6">
            <Text size="small" weight="plus">
              Belum ada preset
            </Text>
            <Text size="small" className="text-ui-fg-subtle">
              Buat preset pertama agar server bisa dibuat cepat dari halaman
              SNode Server.
            </Text>
            <Button type="button" size="small" onClick={openCreate}>
              <Plus />
              Buat Preset Pertama
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {presets.map((preset) => (
              <div
                key={preset.id}
                className="flex flex-col gap-3 rounded-md border border-ui-border-base px-4 py-3 md:flex-row md:items-center md:justify-between"
                data-testid={`preset-item-${preset.id}`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge color="blue" size="small">
                      {preset.name}
                    </Badge>
                    {preset.description && (
                      <Text size="small" className="text-ui-fg-subtle">
                        {preset.description}
                      </Text>
                    )}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                    {formatSpecs(preset).map((spec) => (
                      <Text
                        key={spec.label}
                        size="small"
                        className="text-ui-fg-subtle"
                      >
                        {spec.label}:{" "}
                        <span className="font-medium text-ui-fg-base">
                          {spec.value}
                        </span>
                      </Text>
                    ))}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <IconButton
                    type="button"
                    size="small"
                    variant="transparent"
                    onClick={() => openEdit(preset)}
                    aria-label={`Edit preset ${preset.name}`}
                    title="Edit preset"
                    data-testid={`preset-edit-${preset.id}`}
                  >
                    <Pencil />
                  </IconButton>
                  <IconButton
                    type="button"
                    size="small"
                    variant="transparent"
                    onClick={() => handleDelete(preset)}
                    aria-label={`Hapus preset ${preset.name}`}
                    title="Hapus preset"
                    data-testid={`preset-delete-${preset.id}`}
                  >
                    <Trash />
                  </IconButton>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export const config = defineRouteConfig({
  label: "Spek Config",
  icon: CircleSliders,
})

export default SpekConfigPage
