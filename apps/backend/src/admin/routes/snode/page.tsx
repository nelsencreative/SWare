"use client"

import {
  ArrowPath,
  Pause,
  PencilSquare,
  PlaySolid,
  Plus,
  Server,
  Trash,
  User,
  Wrench,
} from "@medusajs/icons"
import { defineRouteConfig } from "@medusajs/admin-sdk"
import {
  Badge,
  Button,
  Heading,
  IconButton,
  Input,
  Label,
  Select,
  Text,
  Textarea,
  toast,
} from "@medusajs/ui"
import { useCallback, useEffect, useMemo, useState } from "react"
import UserFormModal from "../../components/snode/user-form-modal"
import {
  createSNodeServer,
  getSNodeAllocations,
  getSNodeOverview,
  runSNodeServerAction,
  type SNodeAction,
  type SNodeAllocationOption,
  type SNodeOverview,
  type SNodePreset,
  type SNodeServerCondition,
  type SNodeServerItem,
  type SNodeUserOption,
} from "../../lib/snode-api"

type ToneColor = "green" | "orange" | "red" | "grey"

const toneColor: Record<SNodeServerCondition["tone"], ToneColor> = {
  success: "green",
  warning: "orange",
  danger: "red",
  neutral: "grey",
}

const expiryOptions = [7, 14, 30, 60, 90]

const toMb = (mb: number) => {
  if (mb >= 1024) {
    const gb = mb / 1024
    return `${Number.isInteger(gb) ? gb : gb.toFixed(1)} GB`
  }
  return `${mb} MB`
}

const formatDate = (value: string | null) => {
  if (!value) return "-"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "-"
  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  })
}

const daysLeft = (value: string | null) => {
  if (!value) return null
  const diff = new Date(value).getTime() - Date.now()
  if (Number.isNaN(diff)) return null
  return Math.ceil(diff / (24 * 60 * 60 * 1000))
}

const presetSummary = (preset: SNodePreset) =>
  `${toMb(preset.memory)} RAM / ${preset.cpu}% CPU / ${toMb(preset.disk)} Disk`

type ManualForm = {
  name: string
  description: string
  ownerId: string
  nodeId: string
  primaryAllocationId: string
  additionalAllocations: number[]
  eggId: string
  dockerImage: string
  startup: string
  environment: Record<string, string>
  presetId: string
  memory: string
  cpu: string
  disk: string
  swap: string
  io: string
  threads: string
  allocationLimit: string
  backupLimit: string
  databaseLimit: string
  expiryDays: string
}

const emptyManual: ManualForm = {
  name: "",
  description: "",
  ownerId: "",
  nodeId: "",
  primaryAllocationId: "",
  additionalAllocations: [],
  eggId: "",
  dockerImage: "",
  startup: "",
  environment: {},
  presetId: "",
  memory: "1024",
  cpu: "100",
  disk: "5120",
  swap: "0",
  io: "500",
  threads: "",
  allocationLimit: "1",
  backupLimit: "0",
  databaseLimit: "0",
  expiryDays: "30",
}

type OwnerFieldProps = {
  prefix: "quick" | "manual"
  users: SNodeUserOption[]
  value: string
  onChange: (value: string) => void
  onCreated: (user: SNodeUserOption) => Promise<void> | void
  onUpdated: (user: SNodeUserOption) => Promise<void> | void
  disabled?: boolean
}

const OwnerField = ({
  prefix,
  users,
  value,
  onChange,
  onCreated,
  onUpdated,
  disabled,
}: OwnerFieldProps) => {
  const [modal, setModal] = useState<
    { mode: "create" } | { mode: "edit"; user: SNodeUserOption } | null
  >(null)
  const selectedUser = users.find((user) => String(user.id) === value)

  return (
    <div className="flex flex-col gap-y-2">
      <div className="flex items-center justify-between gap-2">
        <Label className="font-medium">Owner</Label>
        <div className="flex items-center gap-1">
          {selectedUser && (
            <IconButton
              type="button"
              size="small"
              variant="transparent"
              onClick={() => setModal({ mode: "edit", user: selectedUser })}
              disabled={disabled}
              aria-label={`Edit user ${selectedUser.username}`}
              title="Edit user"
              data-testid={`${prefix}-edit-user-toggle`}
            >
              <PencilSquare />
            </IconButton>
          )}
          <IconButton
            type="button"
            size="small"
            variant="transparent"
            onClick={() => setModal({ mode: "create" })}
            disabled={disabled}
            aria-label="Create User"
            title="Create User"
            data-testid={`${prefix}-create-user-toggle`}
          >
            <User />
          </IconButton>
        </div>
      </div>
      <Select value={value} onValueChange={onChange} disabled={disabled}>
        <Select.Trigger data-testid={`${prefix}-owner-select`}>
          {selectedUser?.username ?? "Pilih owner"}
        </Select.Trigger>
        <Select.Content>
          {users.map((user) => (
            <Select.Item key={user.id} value={String(user.id)}>
              {user.username} ({user.email})
            </Select.Item>
          ))}
        </Select.Content>
      </Select>

      {modal && (
        <UserFormModal
          mode={modal.mode}
          user={modal.mode === "edit" ? modal.user : null}
          onClose={() => setModal(null)}
          onSaved={modal.mode === "edit" ? onUpdated : onCreated}
        />
      )}
    </div>
  )
}

const SNodePage = () => {
  const [overview, setOverview] = useState<SNodeOverview | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState<string | null>(null)
  const [createMode, setCreateMode] = useState<"quick" | "manual" | null>(null)

  const [quickName, setQuickName] = useState("")
  const [quickOwnerId, setQuickOwnerId] = useState("")
  const [quickPresetId, setQuickPresetId] = useState("")
  const [quickExpiry, setQuickExpiry] = useState("30")
  const [quickSaving, setQuickSaving] = useState(false)

  const [manual, setManual] = useState<ManualForm>(emptyManual)
  const [allocations, setAllocations] = useState<SNodeAllocationOption[]>([])
  const [allocationsLoading, setAllocationsLoading] = useState(false)
  const [manualSaving, setManualSaving] = useState(false)

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true)
    try {
      const data = await getSNodeOverview()
      setOverview(data)
      setQuickOwnerId((current) =>
        current || (data.users[0] ? String(data.users[0].id) : "")
      )
      setQuickPresetId((current) => current || (data.presets[0]?.id ?? ""))
      setManual((current) => ({
        ...current,
        ownerId:
          current.ownerId || (data.users[0] ? String(data.users[0].id) : ""),
        nodeId:
          current.nodeId ||
          (data.defaults.node_id ? String(data.defaults.node_id) : ""),
        eggId:
          current.eggId ||
          (data.defaults.egg_id ? String(data.defaults.egg_id) : ""),
      }))
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal memuat data SNode."
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const selectedEgg = useMemo(
    () => overview?.eggs.find((egg) => String(egg.id) === manual.eggId) ?? null,
    [overview, manual.eggId]
  )

  useEffect(() => {
    if (!manual.nodeId) {
      setAllocations([])
      return
    }
    let active = true
    setAllocationsLoading(true)
    getSNodeAllocations(Number(manual.nodeId))
      .then((items) => {
        if (active) setAllocations(items)
      })
      .catch(() => {
        if (active) setAllocations([])
      })
      .finally(() => {
        if (active) setAllocationsLoading(false)
      })
    return () => {
      active = false
    }
  }, [manual.nodeId])

  const freeAllocations = allocations.filter((item) => !item.assigned)
  const primaryAllocation = allocations.find(
    (item) => String(item.id) === manual.primaryAllocationId
  )

  const applyPresetToManual = (presetId: string) => {
    const preset = overview?.presets.find((item) => item.id === presetId)
    setManual((current) => ({
      ...current,
      presetId,
      memory: preset ? String(preset.memory) : current.memory,
      cpu: preset ? String(preset.cpu) : current.cpu,
      disk: preset ? String(preset.disk) : current.disk,
      swap: preset ? String(preset.swap) : current.swap,
      io: preset ? String(preset.io) : current.io,
      threads: preset ? (preset.threads ?? "") : current.threads,
      allocationLimit: preset
        ? String(preset.allocation_limit)
        : current.allocationLimit,
      backupLimit: preset ? String(preset.backup_limit) : current.backupLimit,
      databaseLimit: preset
        ? String(preset.database_limit)
        : current.databaseLimit,
    }))
  }

  const handleQuickUserCreated = async (user: SNodeUserOption) => {
    setQuickOwnerId(String(user.id))
    await load(true)
  }

  const handleManualUserCreated = async (user: SNodeUserOption) => {
    setManual((current) => ({ ...current, ownerId: String(user.id) }))
    await load(true)
  }

  const handleUserUpdated = async () => {
    await load(true)
  }

  const handleQuickCreate = async () => {
    if (!quickName.trim()) {
      toast.error("Nama server wajib diisi.")
      return
    }
    if (!quickOwnerId) {
      toast.error("Pilih owner server.")
      return
    }
    if (!quickPresetId) {
      toast.error("Pilih preset Spek Config.")
      return
    }
    setQuickSaving(true)
    try {
      await createSNodeServer({
        mode: "quick",
        name: quickName.trim(),
        owner_id: Number(quickOwnerId),
        preset_id: quickPresetId,
        expiry_days: Number(quickExpiry),
      })
      toast.success("Server SNode berhasil dibuat.")
      setQuickName("")
      setCreateMode(null)
      await load(true)
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal membuat server SNode."
      )
    } finally {
      setQuickSaving(false)
    }
  }

  const handleManualCreate = async () => {
    if (!manual.name.trim()) {
      toast.error("Nama server wajib diisi.")
      return
    }
    if (!manual.ownerId) {
      toast.error("Pilih owner server.")
      return
    }
    if (!manual.nodeId) {
      toast.error("Pilih node.")
      return
    }
    if (!manual.primaryAllocationId) {
      toast.error("Pilih primary allocation.")
      return
    }
    if (!manual.eggId) {
      toast.error("Pilih egg.")
      return
    }
    setManualSaving(true)
    try {
      await createSNodeServer({
        mode: "manual",
        name: manual.name.trim(),
        description: manual.description.trim() || undefined,
        owner_id: Number(manual.ownerId),
        node_id: Number(manual.nodeId),
        primary_allocation_id: Number(manual.primaryAllocationId),
        additional_allocations: manual.additionalAllocations,
        egg_id: Number(manual.eggId),
        docker_image: manual.dockerImage.trim() || undefined,
        startup: manual.startup.trim() || undefined,
        environment: manual.environment,
        preset_id: manual.presetId || null,
        expiry_days: Number(manual.expiryDays),
        limits: {
          memory: Number(manual.memory),
          cpu: Number(manual.cpu),
          disk: Number(manual.disk),
          swap: Number(manual.swap || 0),
          io: Number(manual.io || 500),
          threads: manual.threads.trim() || null,
        },
        feature_limits: {
          allocations: Number(manual.allocationLimit || 0),
          backups: Number(manual.backupLimit || 0),
          databases: Number(manual.databaseLimit || 0),
        },
      })
      toast.success("Server SNode berhasil dibuat.")
      setManual(emptyManual)
      setCreateMode(null)
      await load(true)
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal membuat server SNode."
      )
    } finally {
      setManualSaving(false)
    }
  }

  const handleAction = async (
    server: SNodeServerItem,
    action: SNodeAction
  ) => {
    if (
      action === "delete" &&
      !window.confirm(
        `Hapus server "${server.name}" secara permanen dari SNode?`
      )
    ) {
      return
    }
    setBusy(`${server.id}:${action}`)
    try {
      const result = await runSNodeServerAction(server.id, action)
      toast.success(result.message)
      await load(true)
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Aksi server gagal dijalankan."
      )
    } finally {
      setBusy(null)
    }
  }

  const servers = overview?.servers ?? []
  const selectedQuickPreset =
    overview?.presets.find((preset) => preset.id === quickPresetId) ?? null

  return (
    <div className="flex flex-col gap-y-4" data-testid="snode-page">
      <div className="flex flex-col gap-3 rounded-lg border border-ui-border-base bg-ui-bg-base px-6 py-5 shadow-elevation-card-rest md:flex-row md:items-center md:justify-between">
        <div>
          <Heading level="h1">SNode Server</Heading>
          <Text size="small" className="text-ui-fg-subtle">
            Kelola server pelanggan di SNode langsung dari dashboard SWare.
          </Text>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge
            size="small"
            color={overview?.configured && !overview?.error ? "green" : "orange"}
            data-testid="snode-connection-badge"
          >
            {loading
              ? "Memuat..."
              : overview?.configured && !overview?.error
                ? "Terhubung"
                : "Belum terhubung"}
          </Badge>
          <IconButton
            type="button"
            size="small"
            onClick={() => load()}
            aria-label="Refresh data SNode"
            title="Refresh"
            data-testid="snode-refresh-button"
          >
            <ArrowPath />
          </IconButton>
          <Button
            type="button"
            size="small"
            variant="secondary"
            onClick={() => setCreateMode(createMode === "manual" ? null : "manual")}
            data-testid="snode-manual-toggle"
          >
            <Plus />
            Manual
          </Button>
          <Button
            type="button"
            size="small"
            variant="primary"
            onClick={() => setCreateMode(createMode === "quick" ? null : "quick")}
            disabled={!overview?.presets.length}
            data-testid="snode-quick-toggle"
          >
            <Plus />
            Buat Server
          </Button>
        </div>
      </div>

      {overview?.error && (
        <div className="rounded-lg border border-red-500/40 bg-red-500/5 px-4 py-3">
          <Text size="small" className="text-ui-fg-error">
            {overview.error}
          </Text>
        </div>
      )}

      {createMode === "quick" && overview && (
        <div
          className="flex flex-col gap-y-4 rounded-lg border border-ui-border-base bg-ui-bg-base p-5 shadow-elevation-card-rest"
          data-testid="snode-quick-form"
        >
          <div className="flex items-center justify-between gap-2 border-b border-ui-border-base pb-3">
            <div>
              <Text size="small" weight="plus" className="block">
                Buat Server Cepat
              </Text>
              <Text size="small" className="text-ui-fg-subtle">
                Node dan allocation dipilih otomatis, egg default{" "}
                {overview.default_egg_name}.
              </Text>
            </div>
            <Badge color="blue" size="small">
              Quick
            </Badge>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="flex flex-col gap-y-2">
              <Label htmlFor="quick-name" className="font-medium">
                Nama Server
              </Label>
              <Input
                id="quick-name"
                value={quickName}
                onChange={(event) => setQuickName(event.target.value)}
                placeholder="Contoh: Bot-WA-01"
                disabled={quickSaving}
                data-testid="quick-name-input"
              />
            </div>
            <OwnerField
              prefix="quick"
              users={overview.users}
              value={quickOwnerId}
              onChange={setQuickOwnerId}
              onCreated={handleQuickUserCreated}
              onUpdated={handleUserUpdated}
              disabled={quickSaving}
            />
          </div>

          <div className="flex flex-col gap-y-2">
            <Label className="font-medium">Preset Spek Config</Label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {overview.presets.map((preset) => {
                const active = preset.id === quickPresetId
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setQuickPresetId(preset.id)}
                    className={`flex flex-col items-start gap-1 rounded-md border px-3 py-2 text-left transition-colors ${
                      active
                        ? "border-ui-border-interactive bg-ui-bg-interactive/5"
                        : "border-ui-border-base hover:bg-ui-bg-subtle"
                    }`}
                    data-testid={`quick-preset-${preset.id}`}
                  >
                    <Text size="small" weight="plus">
                      {preset.name}
                    </Text>
                    <Text size="small" className="text-ui-fg-subtle">
                      {presetSummary(preset)}
                    </Text>
                  </button>
                )
              })}
            </div>
            {selectedQuickPreset?.description && (
              <Text size="small" className="text-ui-fg-subtle">
                {selectedQuickPreset.description}
              </Text>
            )}
          </div>

          <div className="flex flex-col gap-y-2">
            <Label className="font-medium">Masa Aktif</Label>
            <div className="flex flex-wrap gap-2">
              {expiryOptions.map((days) => (
                <Button
                  key={days}
                  type="button"
                  size="small"
                  variant={String(days) === quickExpiry ? "primary" : "secondary"}
                  onClick={() => setQuickExpiry(String(days))}
                  data-testid={`quick-expiry-${days}`}
                >
                  {days} hari
                </Button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-ui-border-base pt-3">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setCreateMode(null)}
              disabled={quickSaving}
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={handleQuickCreate}
              isLoading={quickSaving}
              data-testid="quick-submit-button"
            >
              Buat Server
            </Button>
          </div>
        </div>
      )}

      {createMode === "manual" && overview && (
        <div
          className="flex flex-col gap-y-5 rounded-lg border border-ui-border-base bg-ui-bg-base p-5 shadow-elevation-card-rest"
          data-testid="snode-manual-form"
        >
          <div className="flex items-center justify-between gap-2 border-b border-ui-border-base pb-3">
            <div>
              <Text size="small" weight="plus" className="block">
                Buat Server Manual
              </Text>
              <Text size="small" className="text-ui-fg-subtle">
                Atur node, allocation, egg, environment, dan spesifikasi secara
                lengkap.
              </Text>
            </div>
            <Badge color="purple" size="small">
              Manual
            </Badge>
          </div>

          <div className="flex flex-col gap-y-3">
            <Text size="small" weight="plus">
              Identitas
            </Text>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="flex flex-col gap-y-2">
                <Label htmlFor="manual-name" className="font-medium">
                  Nama Server
                </Label>
                <Input
                  id="manual-name"
                  value={manual.name}
                  onChange={(event) =>
                    setManual((current) => ({
                      ...current,
                      name: event.target.value,
                    }))
                  }
                  placeholder="Contoh: Bot-WA-02"
                  disabled={manualSaving}
                  data-testid="manual-name-input"
                />
              </div>
              <OwnerField
                prefix="manual"
                users={overview.users}
                value={manual.ownerId}
                onChange={(value) =>
                  setManual((current) => ({ ...current, ownerId: value }))
                }
                onCreated={handleManualUserCreated}
                onUpdated={handleUserUpdated}
                disabled={manualSaving}
              />
              <div className="flex flex-col gap-y-2 md:col-span-2">
                <Label htmlFor="manual-description" className="font-medium">
                  Deskripsi (opsional)
                </Label>
                <Textarea
                  id="manual-description"
                  rows={2}
                  value={manual.description}
                  onChange={(event) =>
                    setManual((current) => ({
                      ...current,
                      description: event.target.value,
                    }))
                  }
                  disabled={manualSaving}
                  data-testid="manual-description-input"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-y-3 border-t border-ui-border-base pt-4">
            <Text size="small" weight="plus">
              Node & Allocation
            </Text>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="flex flex-col gap-y-2">
                <Label className="font-medium">Node</Label>
                <Select
                  value={manual.nodeId}
                  onValueChange={(value) =>
                    setManual((current) => ({
                      ...current,
                      nodeId: value,
                      primaryAllocationId: "",
                      additionalAllocations: [],
                    }))
                  }
                >
                  <Select.Trigger data-testid="manual-node-select">
                    {overview.nodes.find(
                      (node) => String(node.id) === manual.nodeId
                    )?.name ?? "Pilih node"}
                  </Select.Trigger>
                  <Select.Content>
                    {overview.nodes.map((node) => (
                      <Select.Item key={node.id} value={String(node.id)}>
                        {node.name} ({node.fqdn})
                      </Select.Item>
                    ))}
                  </Select.Content>
                </Select>
              </div>
              <div className="flex flex-col gap-y-2">
                <Label className="font-medium">Primary Allocation</Label>
                <Select
                  value={manual.primaryAllocationId}
                  onValueChange={(value) =>
                    setManual((current) => ({
                      ...current,
                      primaryAllocationId: value,
                      additionalAllocations: current.additionalAllocations.filter(
                        (id) => String(id) !== value
                      ),
                    }))
                  }
                  disabled={allocationsLoading || !freeAllocations.length}
                >
                  <Select.Trigger data-testid="manual-primary-select">
                    {primaryAllocation
                      ? `${primaryAllocation.ip}:${primaryAllocation.port}`
                      : allocationsLoading
                        ? "Memuat allocation..."
                        : "Pilih allocation"}
                  </Select.Trigger>
                  <Select.Content>
                    {freeAllocations.map((allocation) => (
                      <Select.Item
                        key={allocation.id}
                        value={String(allocation.id)}
                      >
                        {allocation.ip}:{allocation.port}
                        {allocation.alias ? ` (${allocation.alias})` : ""}
                      </Select.Item>
                    ))}
                  </Select.Content>
                </Select>
                <Text size="small" className="text-ui-fg-subtle">
                  {freeAllocations.length} allocation gratis
                </Text>
              </div>
            </div>

            {manual.primaryAllocationId && freeAllocations.length > 1 && (
              <div className="flex flex-col gap-y-2">
                <Label className="font-medium">
                  Additional Allocation (opsional)
                </Label>
                <div className="flex max-h-40 flex-col gap-1 overflow-y-auto rounded-md border border-ui-border-base p-2">
                  {freeAllocations
                    .filter(
                      (allocation) =>
                        String(allocation.id) !== manual.primaryAllocationId
                    )
                    .map((allocation) => {
                      const checked = manual.additionalAllocations.includes(
                        allocation.id
                      )
                      return (
                        <label
                          key={allocation.id}
                          className="flex cursor-pointer items-center gap-2 rounded px-1 py-1 hover:bg-ui-bg-subtle"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(event) =>
                              setManual((current) => ({
                                ...current,
                                additionalAllocations: event.target.checked
                                  ? [
                                      ...current.additionalAllocations,
                                      allocation.id,
                                    ]
                                  : current.additionalAllocations.filter(
                                      (id) => id !== allocation.id
                                    ),
                              }))
                            }
                            disabled={manualSaving}
                          />
                          <Text size="small">
                            {allocation.ip}:{allocation.port}
                            {allocation.alias ? ` (${allocation.alias})` : ""}
                          </Text>
                        </label>
                      )
                    })}
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-y-3 border-t border-ui-border-base pt-4">
            <Text size="small" weight="plus">
              Egg & Konfigurasi
            </Text>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="flex flex-col gap-y-2">
                <Label className="font-medium">Egg</Label>
                <Select
                  value={manual.eggId}
                  onValueChange={(value) => {
                    const egg = overview.eggs.find(
                      (item) => String(item.id) === value
                    )
                    const defaults: Record<string, string> = {}
                    egg?.variables.forEach((variable) => {
                      defaults[variable.env_variable] = variable.default_value ?? ""
                    })
                    setManual((current) => ({
                      ...current,
                      eggId: value,
                      dockerImage: egg?.docker_image ?? "",
                      startup: egg?.startup ?? "",
                      environment: defaults,
                    }))
                  }}
                >
                  <Select.Trigger data-testid="manual-egg-select">
                    {selectedEgg?.name ?? "Pilih egg"}
                  </Select.Trigger>
                  <Select.Content>
                    {overview.eggs.map((egg) => (
                      <Select.Item key={egg.id} value={String(egg.id)}>
                        {egg.name}
                      </Select.Item>
                    ))}
                  </Select.Content>
                </Select>
              </div>
              <div className="flex flex-col gap-y-2">
                <Label htmlFor="manual-version" className="font-medium">
                  Docker Image
                </Label>
                <Select
                  value={manual.dockerImage}
                  onValueChange={(value) =>
                    setManual((current) => ({
                      ...current,
                      dockerImage: value,
                    }))
                  }
                  disabled={!selectedEgg}
                >
                  <Select.Trigger data-testid="manual-image-select">
                    {manual.dockerImage || "Pilih image"}
                  </Select.Trigger>
                  <Select.Content>
                    {Object.entries(selectedEgg?.docker_images ?? {}).map(
                      ([key, value]) => (
                        <Select.Item key={key} value={value}>
                          {key}
                        </Select.Item>
                      )
                    )}
                  </Select.Content>
                </Select>
              </div>
              <div className="flex flex-col gap-y-2 md:col-span-2">
                <Label htmlFor="manual-startup" className="font-medium">
                  Startup Command
                </Label>
                <Input
                  id="manual-startup"
                  value={manual.startup}
                  onChange={(event) =>
                    setManual((current) => ({
                      ...current,
                      startup: event.target.value,
                    }))
                  }
                  disabled={manualSaving}
                  data-testid="manual-startup-input"
                />
              </div>
            </div>

            {selectedEgg && selectedEgg.variables.length > 0 && (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {selectedEgg.variables.map((variable) => (
                  <div key={variable.env_variable} className="flex flex-col gap-y-2">
                    <Label className="font-medium">
                      {variable.name || variable.env_variable}
                    </Label>
                    <Input
                      value={manual.environment[variable.env_variable] ?? ""}
                      onChange={(event) =>
                        setManual((current) => ({
                          ...current,
                          environment: {
                            ...current.environment,
                            [variable.env_variable]: event.target.value,
                          },
                        }))
                      }
                      disabled={manualSaving}
                      data-testid={`manual-env-${variable.env_variable}`}
                    />
                    {variable.description && (
                      <Text size="small" className="text-ui-fg-subtle">
                        {variable.description}
                      </Text>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col gap-y-3 border-t border-ui-border-base pt-4">
            <Text size="small" weight="plus">
              Spesifikasi
            </Text>
            <div className="flex flex-col gap-y-2">
              <Label className="font-medium">Preset Spek Config (opsional)</Label>
              <Select
                value={manual.presetId}
                onValueChange={applyPresetToManual}
              >
                <Select.Trigger data-testid="manual-preset-select">
                  {overview.presets.find(
                    (preset) => preset.id === manual.presetId
                  )?.name ?? "Custom (tanpa preset)"}
                </Select.Trigger>
                <Select.Content>
                  {overview.presets.map((preset) => (
                    <Select.Item key={preset.id} value={preset.id}>
                      {preset.name} - {presetSummary(preset)}
                    </Select.Item>
                  ))}
                </Select.Content>
              </Select>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {(
                [
                  { key: "memory", label: "Memory (MB)", testId: "manual-memory-input" },
                  { key: "cpu", label: "CPU (%)", testId: "manual-cpu-input" },
                  { key: "disk", label: "Disk (MB)", testId: "manual-disk-input" },
                  { key: "swap", label: "Swap (MB)", testId: "manual-swap-input" },
                  { key: "io", label: "IO Weight", testId: "manual-io-input" },
                  { key: "threads", label: "CPU Threads", testId: "manual-threads-input" },
                  { key: "allocationLimit", label: "Allocation Limit", testId: "manual-allocation-limit-input" },
                  { key: "backupLimit", label: "Backup Limit", testId: "manual-backup-limit-input" },
                  { key: "databaseLimit", label: "Database Limit", testId: "manual-database-limit-input" },
                ] as const
              ).map((field) => (
                <div key={field.key} className="flex flex-col gap-y-2">
                  <Label className="font-medium">{field.label}</Label>
                  <Input
                    type={field.key === "threads" ? "text" : "number"}
                    min={field.key === "threads" ? undefined : 0}
                    value={manual[field.key]}
                    onChange={(event) =>
                      setManual((current) => ({
                        ...current,
                        [field.key]: event.target.value,
                      }))
                    }
                    disabled={manualSaving}
                    data-testid={field.testId}
                  />
                </div>
              ))}
            </div>
            <div className="flex flex-col gap-y-2">
              <Label className="font-medium">Masa Aktif (hari)</Label>
              <div className="flex flex-wrap gap-2">
                {expiryOptions.map((days) => (
                  <Button
                    key={days}
                    type="button"
                    size="small"
                    variant={
                      String(days) === manual.expiryDays ? "primary" : "secondary"
                    }
                    onClick={() =>
                      setManual((current) => ({
                        ...current,
                        expiryDays: String(days),
                      }))
                    }
                    data-testid={`manual-expiry-${days}`}
                  >
                    {days} hari
                  </Button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-ui-border-base pt-3">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setCreateMode(null)}
              disabled={manualSaving}
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={handleManualCreate}
              isLoading={manualSaving}
              data-testid="manual-submit-button"
            >
              Buat Server Manual
            </Button>
          </div>
        </div>
      )}

      <div
        className="flex flex-col gap-y-3 rounded-lg border border-ui-border-base bg-ui-bg-base p-5 shadow-elevation-card-rest"
        data-testid="snode-server-list"
      >
        <div className="flex items-center justify-between gap-2 border-b border-ui-border-base pb-3">
          <div>
            <Text size="small" weight="plus" className="block">
              Daftar Server
            </Text>
            <Text size="small" className="text-ui-fg-subtle">
              {overview?.panel_url
                ? `Terhubung ke ${overview.panel_url}`
                : "Server SNode yang terdaftar."}
            </Text>
          </div>
          <Badge size="small" color="grey">
            {servers.length} server
          </Badge>
        </div>

        {loading ? (
          <Text size="small" className="text-ui-fg-subtle">
            Memuat server...
          </Text>
        ) : servers.length === 0 ? (
          <div className="flex flex-col items-start gap-2 rounded-lg border border-dashed border-ui-border-base px-4 py-6">
            <Text size="small" weight="plus">
              Belum ada server
            </Text>
            <Text size="small" className="text-ui-fg-subtle">
              Buat server pertama menggunakan preset Spek Config.
            </Text>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {servers.map((server) => {
              const remaining = daysLeft(server.expires_at)
              const actionBusy = busy?.startsWith(`${server.id}:`)
              return (
                <div
                  key={server.id}
                  className="flex flex-col gap-3 rounded-md border border-ui-border-base px-4 py-3 lg:flex-row lg:items-center lg:justify-between"
                  data-testid={`snode-server-${server.id}`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Text size="small" weight="plus">
                        {server.name}
                      </Text>
                      <Badge
                        size="small"
                        color={toneColor[server.condition.tone]}
                        data-testid={`snode-server-condition-${server.id}`}
                      >
                        {server.condition.label}
                      </Badge>
                      <Badge size="small" color="blue">
                        {server.preset.name}
                      </Badge>
                      {server.suspended && (
                        <Badge size="small" color="red">
                          Suspended
                        </Badge>
                      )}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                      <Text size="small" className="text-ui-fg-subtle">
                        Owner:{" "}
                        <span className="font-medium text-ui-fg-base">
                          {server.owner.username}
                        </span>
                      </Text>
                      <Text size="small" className="text-ui-fg-subtle">
                        Node:{" "}
                        <span className="font-medium text-ui-fg-base">
                          {server.node.name}
                        </span>
                      </Text>
                      <Text size="small" className="text-ui-fg-subtle">
                        Allocation:{" "}
                        <span className="font-medium text-ui-fg-base">
                          {server.allocation}
                        </span>
                      </Text>
                      <Text size="small" className="text-ui-fg-subtle">
                        Spek:{" "}
                        <span className="font-medium text-ui-fg-base">
                          {toMb(server.limits.memory)} / {server.limits.cpu}% /{" "}
                          {toMb(server.limits.disk)}
                        </span>
                      </Text>
                      <Text size="small" className="text-ui-fg-subtle">
                        Expiry:{" "}
                        <span
                          className={`font-medium ${
                            server.expired ? "text-ui-fg-error" : "text-ui-fg-base"
                          }`}
                        >
                          {formatDate(server.expires_at)}
                          {remaining !== null
                            ? server.expired
                              ? " (lewat)"
                              : ` (${remaining} hari)`
                            : ""}
                        </span>
                      </Text>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    {server.suspended ? (
                      <IconButton
                        type="button"
                        size="small"
                        variant="transparent"
                        onClick={() => handleAction(server, "unsuspend")}
                        disabled={actionBusy}
                        aria-label={`Unsuspend ${server.name}`}
                        title="Unsuspend"
                        data-testid={`snode-unsuspend-${server.id}`}
                      >
                        <PlaySolid />
                      </IconButton>
                    ) : (
                      <IconButton
                        type="button"
                        size="small"
                        variant="transparent"
                        onClick={() => handleAction(server, "suspend")}
                        disabled={actionBusy}
                        aria-label={`Suspend ${server.name}`}
                        title="Suspend"
                        data-testid={`snode-suspend-${server.id}`}
                      >
                        <Pause />
                      </IconButton>
                    )}
                    <IconButton
                      type="button"
                      size="small"
                      variant="transparent"
                      onClick={() => handleAction(server, "reinstall")}
                      disabled={actionBusy}
                      aria-label={`Reinstall ${server.name}`}
                      title="Reinstall"
                      data-testid={`snode-reinstall-${server.id}`}
                    >
                      <Wrench />
                    </IconButton>
                    <IconButton
                      type="button"
                      size="small"
                      variant="transparent"
                      onClick={() => handleAction(server, "delete")}
                      disabled={actionBusy}
                      aria-label={`Hapus ${server.name}`}
                      title="Hapus"
                      data-testid={`snode-delete-${server.id}`}
                    >
                      <Trash />
                    </IconButton>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

export const config = defineRouteConfig({
  label: "SNode Server",
  icon: Server,
})

export default SNodePage
