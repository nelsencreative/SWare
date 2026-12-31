"use client"

import { CogSixTooth, Pencil, Plus, Trash } from "@medusajs/icons"
import { defineRouteConfig } from "@medusajs/admin-sdk"
import {
  Badge,
  Button,
  Heading,
  Input,
  Label,
  Switch,
  Text,
  Textarea,
  toast,
} from "@medusajs/ui"
import { useCallback, useEffect, useState } from "react"
import {
  deleteAgentSkill,
  getAgentSettings,
  listAgentSkills,
  scanMonitoring,
  triggerMonitoringTest,
  updateAgentSettings,
  type AgentSettings,
  type AgentSkill,
} from "../../lib/agent-api"
import SkillEditorModal from "../../components/agent/skill-editor-modal"

type SettingsForm = {
  api_key: string
  base_url: string
  model: string
  system_instructions: string
  monitoring_enabled: boolean
  n8n_webhook_url: string
  n8n_webhook_secret: string
  telegram_chat_id: string
  monitor_low_stock: boolean
  low_stock_threshold: string
  monitor_low_rating: boolean
  low_rating_max: string
  monitor_help_reports: boolean
}

const emptyForm: SettingsForm = {
  api_key: "",
  base_url: "https://9router.nelsencreative.com/v1",
  model: "nelsen-ai",
  system_instructions: "",
  monitoring_enabled: true,
  n8n_webhook_url: "",
  n8n_webhook_secret: "",
  telegram_chat_id: "",
  monitor_low_stock: true,
  low_stock_threshold: "5",
  monitor_low_rating: true,
  low_rating_max: "4",
  monitor_help_reports: true,
}

const formFromSettings = (settings: AgentSettings): SettingsForm => ({
  api_key: "",
  base_url: settings.base_url,
  model: settings.model,
  system_instructions: settings.system_instructions,
  monitoring_enabled: settings.monitoring_enabled,
  n8n_webhook_url: settings.n8n_webhook_url,
  n8n_webhook_secret: "",
  telegram_chat_id: settings.telegram_chat_id,
  monitor_low_stock: settings.monitor_low_stock,
  low_stock_threshold: String(settings.low_stock_threshold),
  monitor_low_rating: settings.monitor_low_rating,
  low_rating_max: String(settings.low_rating_max),
  monitor_help_reports: settings.monitor_help_reports,
})

const AutomationPage = () => {
  const [settings, setSettings] = useState<AgentSettings | null>(null)
  const [form, setForm] = useState<SettingsForm>(emptyForm)
  const [skills, setSkills] = useState<AgentSkill[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [editorOpen, setEditorOpen] = useState(false)
  const [editingSkill, setEditingSkill] = useState<AgentSkill | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [loadedSettings, loadedSkills] = await Promise.all([
        getAgentSettings(),
        listAgentSkills(),
      ])
      setSettings(loadedSettings)
      setForm(formFromSettings(loadedSettings))
      setSkills(loadedSkills)
      setError(null)
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal memuat Automation."
      setError(message)
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const loadSkills = useCallback(async () => {
    try {
      const loaded = await listAgentSkills()
      setSkills(loaded)
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal memuat daftar skill."
      )
    }
  }, [])

  const handleSave = async () => {
    const payload: Record<string, unknown> = {
      base_url: form.base_url.trim(),
      model: form.model.trim(),
      system_instructions: form.system_instructions,
      monitoring_enabled: form.monitoring_enabled,
      n8n_webhook_url: form.n8n_webhook_url.trim(),
      telegram_chat_id: form.telegram_chat_id.trim(),
      monitor_low_stock: form.monitor_low_stock,
      low_stock_threshold: Number(form.low_stock_threshold),
      monitor_low_rating: form.monitor_low_rating,
      low_rating_max: Number(form.low_rating_max),
      monitor_help_reports: form.monitor_help_reports,
    }
    if (form.api_key.trim()) {
      payload.openai_api_key = form.api_key.trim()
    }
    if (form.n8n_webhook_secret.trim()) {
      payload.n8n_webhook_secret = form.n8n_webhook_secret.trim()
    }

    setSaving(true)
    setError(null)
    try {
      const updated = await updateAgentSettings(payload)
      setSettings(updated)
      setForm(formFromSettings(updated))
      toast.success("Konfigurasi Automation disimpan.")
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal menyimpan konfigurasi."
      setError(message)
      toast.error(message)
    } finally {
      setSaving(false)
    }
  }

  const handleClearApiKey = async () => {
    if (!window.confirm("Hapus API key Agent yang tersimpan?")) return
    try {
      const updated = await updateAgentSettings({ clear_api_key: true })
      setSettings(updated)
      setForm(formFromSettings(updated))
      toast.success("API key Agent dihapus.")
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal menghapus API key."
      )
    }
  }

  const handleClearWebhookSecret = async () => {
    if (!window.confirm("Hapus webhook secret n8n yang tersimpan?")) return
    try {
      const updated = await updateAgentSettings({
        clear_n8n_webhook_secret: true,
      })
      setSettings(updated)
      setForm(formFromSettings(updated))
      toast.success("Webhook secret dihapus.")
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal menghapus webhook secret."
      )
    }
  }

  const handleTestMonitoring = async () => {
    setTesting(true)
    setError(null)
    try {
      const result = await triggerMonitoringTest()
      if (result.skipped) {
        toast.warning(
          `Event tes dilewati: ${result.reason || "tidak diketahui"}.`
        )
      } else if (result.webhook_sent) {
        toast.success("Tes monitoring dikirim ke AI dan webhook n8n.")
      } else if (result.webhook_error) {
        toast.warning(
          `Laporan dibuat, tetapi webhook n8n gagal: ${result.webhook_error}`
        )
      } else {
        toast.success(
          "Laporan tes dibuat. Isi n8n Webhook URL untuk meneruskan ke Telegram."
        )
      }
      window.dispatchEvent(new Event("sware-monitoring-updated"))
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal mengirim tes monitoring."
      setError(message)
      toast.error(message)
    } finally {
      setTesting(false)
    }
  }

  const handleScanStock = async () => {
    setScanning(true)
    setError(null)
    try {
      const result = await scanMonitoring()
      toast.success(
        `Scan stok selesai: ${result.events} event, ${result.created} laporan dibuat, ${result.skipped} dilewati.`
      )
      window.dispatchEvent(new Event("sware-monitoring-updated"))
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal melakukan scan stok."
      setError(message)
      toast.error(message)
    } finally {
      setScanning(false)
    }
  }

  const handleDeleteSkill = async (skill: AgentSkill) => {
    if (!window.confirm(`Hapus skill ${skill.file_name} (${skill.title})?`)) {
      return
    }
    try {
      await deleteAgentSkill(skill.id)
      toast.success("Skill dihapus.")
      await loadSkills()
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal menghapus skill."
      )
    }
  }

  if (loading) {
    return (
      <div className="rounded-lg border border-ui-border-base bg-ui-bg-base p-6">
        <Text size="small" className="text-ui-fg-subtle">
          Memuat konfigurasi Automation...
        </Text>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-y-4" data-testid="automation-page">
      <div className="flex flex-col gap-3 rounded-lg border border-ui-border-base bg-ui-bg-base px-6 py-5 shadow-elevation-card-rest md:flex-row md:items-center md:justify-between">
        <div>
          <Heading level="h1">Automation</Heading>
          <Text size="small" className="text-ui-fg-subtle">
            Konfigurasi Chat Agent (OpenAI Compatible), Skills markdown, dan
            Smart Monitoring berbasis webhook n8n.
          </Text>
        </div>
        <Button
          type="button"
          variant="primary"
          onClick={handleSave}
          isLoading={saving}
          data-testid="automation-save-settings"
        >
          Simpan Konfigurasi
        </Button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/40 bg-red-500/5 px-4 py-3">
          <Text size="small" className="text-ui-fg-error">
            {error}
          </Text>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <div className="flex flex-col gap-y-4 rounded-lg border border-ui-border-base bg-ui-bg-base p-5 shadow-elevation-card-rest">
          <div className="border-b border-ui-border-base pb-3">
            <Text size="small" weight="plus" className="block">
              Chat Agents
            </Text>
            <Text size="small" className="text-ui-fg-subtle">
              Gunakan endpoint OpenAI Compatible. API key disimpan di backend
              dan tidak ditampilkan penuh.
            </Text>
          </div>

          <div className="flex flex-col gap-y-2">
            <Label htmlFor="automation-api-key" className="font-medium">
              API Key
            </Label>
            <Input
              id="automation-api-key"
              type="password"
              value={form.api_key}
              onChange={(event) =>
                setForm((current) => ({ ...current, api_key: event.target.value }))
              }
              placeholder={
                settings?.has_api_key
                  ? `Tersimpan (${settings.api_key_preview ?? "••••"}) — isi untuk mengganti`
                  : "Masukkan API key endpoint AI"
              }
              autoComplete="new-password"
              disabled={saving}
              data-testid="automation-api-key-input"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Text size="small" className="text-ui-fg-subtle">
                Status:{" "}
                {settings?.has_api_key ? "API key tersimpan" : "Belum diatur"}
              </Text>
              {settings?.has_api_key && (
                <Button
                  type="button"
                  size="small"
                  variant="transparent"
                  onClick={handleClearApiKey}
                  disabled={saving}
                >
                  Hapus API key
                </Button>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-y-2">
            <Label htmlFor="automation-base-url" className="font-medium">
              Base URL / Endpoint
            </Label>
            <Input
              id="automation-base-url"
              value={form.base_url}
              onChange={(event) =>
                setForm((current) => ({ ...current, base_url: event.target.value }))
              }
              placeholder="https://9router.nelsencreative.com/v1"
              disabled={saving}
              data-testid="automation-base-url-input"
            />
            <Text size="small" className="text-ui-fg-subtle">
              Backend memanggil <span className="font-mono">/chat/completions</span>{" "}
              dari base URL ini.
            </Text>
          </div>

          <div className="flex flex-col gap-y-2">
            <Label htmlFor="automation-model" className="font-medium">
              Model
            </Label>
            <Input
              id="automation-model"
              value={form.model}
              onChange={(event) =>
                setForm((current) => ({ ...current, model: event.target.value }))
              }
              placeholder="nelsen-ai"
              disabled={saving}
              data-testid="automation-model-input"
            />
          </div>

          <div className="flex flex-col gap-y-2">
            <Label htmlFor="automation-instructions" className="font-medium">
              Instruksi Agent (custom)
            </Label>
            <Textarea
              id="automation-instructions"
              rows={10}
              value={form.system_instructions}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  system_instructions: event.target.value,
                }))
              }
              placeholder="Tulis aturan/perilaku Agent..."
              className="font-mono text-xs leading-relaxed"
              disabled={saving}
              data-testid="automation-instructions-input"
            />
            <Text size="small" className="text-ui-fg-subtle">
              Instruksi ini digabung dengan daftar path halaman admin, skill
              aktif, dan snapshot database saat Agent menjawab.
            </Text>
          </div>
        </div>

        <div className="flex flex-col gap-y-4 rounded-lg border border-ui-border-base bg-ui-bg-base p-5 shadow-elevation-card-rest">
          <div className="border-b border-ui-border-base pb-3">
            <Text size="small" weight="plus" className="block">
              Smart Monitoring
            </Text>
            <Text size="small" className="text-ui-fg-subtle">
              Event listener backend mengirim laporan Agent ke Overview dan
              meneruskannya ke n8n (mis. Telegram). Pesan tanpa emoji.
            </Text>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-md border border-ui-border-base px-3 py-2">
            <div>
              <Label htmlFor="automation-monitoring-enabled" className="font-medium">
                Aktifkan Smart Monitoring
              </Label>
              <Text size="small" className="text-ui-fg-subtle">
                Master switch untuk semua event monitoring.
              </Text>
            </div>
            <Switch
              id="automation-monitoring-enabled"
              checked={form.monitoring_enabled}
              onCheckedChange={(checked) =>
                setForm((current) => ({
                  ...current,
                  monitoring_enabled: checked,
                }))
              }
              disabled={saving}
              data-testid="automation-monitoring-enabled"
            />
          </div>

          <div className="flex flex-col gap-y-2">
            <Label htmlFor="automation-n8n-url" className="font-medium">
              n8n Webhook URL
            </Label>
            <Input
              id="automation-n8n-url"
              value={form.n8n_webhook_url}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  n8n_webhook_url: event.target.value,
                }))
              }
              placeholder="https://n8n.example.com/webhook/sware"
              disabled={saving}
              data-testid="automation-n8n-url-input"
            />
            <Text size="small" className="text-ui-fg-subtle">
              Import file <span className="font-mono">integrations/n8n/sware-smart-monitoring-workflow.json</span>{" "}
              lalu tempel Production Webhook URL /webhook/sware di sini. URL ini
              dipakai untuk event Smart Monitoring sekaligus sinkronisasi snapshot
              Telegram Agent.
            </Text>
          </div>

          <div className="flex flex-col gap-y-2">
            <Label htmlFor="automation-n8n-secret" className="font-medium">
              Webhook Secret (opsional)
            </Label>
            <Input
              id="automation-n8n-secret"
              type="password"
              value={form.n8n_webhook_secret}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  n8n_webhook_secret: event.target.value,
                }))
              }
              placeholder={
                settings?.has_n8n_webhook_secret
                  ? "Tersimpan — isi untuk mengganti"
                  : "Dikirim sebagai header X-SWare-Secret"
              }
              autoComplete="new-password"
              disabled={saving}
              data-testid="automation-n8n-secret-input"
            />
            {settings?.has_n8n_webhook_secret && (
              <div>
                <Button
                  type="button"
                  size="small"
                  variant="transparent"
                  onClick={handleClearWebhookSecret}
                  disabled={saving}
                >
                  Hapus webhook secret
                </Button>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-y-2">
            <Label htmlFor="automation-telegram-chat" className="font-medium">
              Telegram Chat ID (opsional)
            </Label>
            <Input
              id="automation-telegram-chat"
              value={form.telegram_chat_id}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  telegram_chat_id: event.target.value,
                }))
              }
              placeholder="Contoh: 123456789"
              disabled={saving}
              data-testid="automation-telegram-chat-input"
            />
          </div>

          <div className="flex flex-col gap-y-3 border-t border-ui-border-base pt-4">
            <div className="flex items-center justify-between gap-3">
              <Label htmlFor="automation-low-stock" className="font-medium">
                Monitoring stok menipis/habis
              </Label>
              <Switch
                id="automation-low-stock"
                checked={form.monitor_low_stock}
                onCheckedChange={(checked) =>
                  setForm((current) => ({
                    ...current,
                    monitor_low_stock: checked,
                  }))
                }
                disabled={saving}
              />
            </div>
            <div className="flex items-center gap-2">
              <Label htmlFor="automation-low-stock-threshold" className="text-ui-fg-subtle">
                Ambang batas stok menipis
              </Label>
              <Input
                id="automation-low-stock-threshold"
                type="number"
                min={0}
                max={100000}
                value={form.low_stock_threshold}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    low_stock_threshold: event.target.value,
                  }))
                }
                className="w-28"
                disabled={saving}
                data-testid="automation-low-stock-threshold"
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <Label htmlFor="automation-low-rating" className="font-medium">
                Monitoring testimoni rating rendah
              </Label>
              <Switch
                id="automation-low-rating"
                checked={form.monitor_low_rating}
                onCheckedChange={(checked) =>
                  setForm((current) => ({
                    ...current,
                    monitor_low_rating: checked,
                  }))
                }
                disabled={saving}
              />
            </div>
            <div className="flex items-center gap-2">
              <Label htmlFor="automation-low-rating-max" className="text-ui-fg-subtle">
                Rating dianggap rendah (≤)
              </Label>
              <Input
                id="automation-low-rating-max"
                type="number"
                min={1}
                max={5}
                value={form.low_rating_max}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    low_rating_max: event.target.value,
                  }))
                }
                className="w-20"
                disabled={saving}
                data-testid="automation-low-rating-max"
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <Label htmlFor="automation-help-reports" className="font-medium">
                Monitoring laporan Need Help baru
              </Label>
              <Switch
                id="automation-help-reports"
                checked={form.monitor_help_reports}
                onCheckedChange={(checked) =>
                  setForm((current) => ({
                    ...current,
                    monitor_help_reports: checked,
                  }))
                }
                disabled={saving}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2 border-t border-ui-border-base pt-4">
            <Button
              type="button"
              size="small"
              variant="secondary"
              onClick={handleTestMonitoring}
              isLoading={testing}
              data-testid="automation-test-monitoring"
            >
              Test Monitoring
            </Button>
            <Button
              type="button"
              size="small"
              variant="secondary"
              onClick={handleScanStock}
              isLoading={scanning}
              data-testid="automation-scan-stock"
            >
              Scan Stok Sekarang
            </Button>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-y-4 rounded-lg border border-ui-border-base bg-ui-bg-base p-5 shadow-elevation-card-rest">
        <div className="flex flex-col gap-3 border-b border-ui-border-base pb-3 md:flex-row md:items-center md:justify-between">
          <div>
            <Text size="small" weight="plus" className="block">
              Skills ({skills.length})
            </Text>
            <Text size="small" className="text-ui-fg-subtle">
              File markdown yang bisa dipanggil Agent lewat slash di ruang
              chat, contoh: /review → REVIEW.md. Bisa lebih dari satu skill
              dalam satu pesan.
            </Text>
          </div>
          <Button
            type="button"
            size="small"
            variant="primary"
            onClick={() => {
              setEditingSkill(null)
              setEditorOpen(true)
            }}
            data-testid="automation-add-skill"
          >
            <Plus />
            Tambah Skill
          </Button>
        </div>

        {skills.length === 0 ? (
          <div className="rounded-lg border border-dashed border-ui-border-strong p-6">
            <Text size="small" className="text-ui-fg-subtle">
              Belum ada skill. Klik Tambah Skill untuk membuat file markdown
              pertama.
            </Text>
          </div>
        ) : (
          <div
            className="grid grid-cols-1 gap-3 lg:grid-cols-2 2xl:grid-cols-3"
            data-testid="automation-skills-list"
          >
            {skills.map((skill) => (
              <div
                key={skill.id}
                className="flex flex-col gap-y-2 rounded-lg border border-ui-border-base bg-ui-bg-component p-4"
                data-testid={`automation-skill-${skill.name}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Text size="small" weight="plus" className="block">
                      {skill.title}
                    </Text>
                    <Text
                      size="small"
                      className="font-mono text-[11px] text-ui-fg-subtle"
                    >
                      /{skill.name} → {skill.file_name}
                    </Text>
                  </div>
                  <Badge
                    size="small"
                    color={skill.is_active ? "green" : "grey"}
                  >
                    {skill.is_active ? "Aktif" : "Nonaktif"}
                  </Badge>
                </div>
                <Text size="small" className="line-clamp-2 text-ui-fg-subtle">
                  {skill.description || "Tanpa deskripsi."}
                </Text>
                <div className="mt-auto flex items-center gap-x-1 border-t border-ui-border-base pt-2">
                  <Button
                    type="button"
                    size="small"
                    variant="secondary"
                    onClick={() => {
                      setEditingSkill(skill)
                      setEditorOpen(true)
                    }}
                    data-testid={`automation-skill-edit-${skill.name}`}
                  >
                    <Pencil />
                    Edit
                  </Button>
                  <Button
                    type="button"
                    size="small"
                    variant="transparent"
                    onClick={() => handleDeleteSkill(skill)}
                    data-testid={`automation-skill-delete-${skill.name}`}
                  >
                    <Trash />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {editorOpen && (
        <SkillEditorModal
          skill={editingSkill}
          onClose={() => {
            setEditorOpen(false)
            setEditingSkill(null)
          }}
          onSaved={loadSkills}
        />
      )}
    </div>
  )
}

export const config = defineRouteConfig({
  label: "Automation",
  icon: CogSixTooth,
})

export default AutomationPage
