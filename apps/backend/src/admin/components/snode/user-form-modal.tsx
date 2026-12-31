"use client"

import { WandSparkle } from "@medusajs/icons"
import {
  Button,
  FocusModal,
  IconButton,
  Input,
  Label,
  Select,
  Text,
  toast,
} from "@medusajs/ui"
import { useEffect, useState } from "react"
import {
  createSNodeUser,
  updateSNodeUser,
  type SNodeUserOption,
} from "../../lib/snode-api"

export const LANGUAGE_OPTIONS = [
  { value: "id", label: "Bahasa Indonesia (id)" },
  { value: "en", label: "English (en)" },
  { value: "ar", label: "العربية (ar)" },
  { value: "bg", label: "Български (bg)" },
  { value: "cs", label: "Čeština (cs)" },
  { value: "da", label: "Dansk (da)" },
  { value: "de", label: "Deutsch (de)" },
  { value: "el", label: "Ελληνικά (el)" },
  { value: "es", label: "Español (es)" },
  { value: "fi", label: "Suomi (fi)" },
  { value: "fr", label: "Français (fr)" },
  { value: "hu", label: "Magyar (hu)" },
  { value: "it", label: "Italiano (it)" },
  { value: "ja", label: "日本語 (ja)" },
  { value: "ko", label: "한국어 (ko)" },
  { value: "lt", label: "Lietuvių (lt)" },
  { value: "nl", label: "Nederlands (nl)" },
  { value: "no", label: "Norsk (no)" },
  { value: "pl", label: "Polski (pl)" },
  { value: "pt", label: "Português (pt)" },
  { value: "pt_BR", label: "Português Brasil (pt_BR)" },
  { value: "ro", label: "Română (ro)" },
  { value: "ru", label: "Русский (ru)" },
  { value: "sk", label: "Slovenčina (sk)" },
  { value: "sr", label: "Српски (sr)" },
  { value: "sv", label: "Svenska (sv)" },
  { value: "tr", label: "Türkçe (tr)" },
  { value: "uk", label: "Українська (uk)" },
  { value: "vi", label: "Tiếng Việt (vi)" },
  { value: "zh_CN", label: "简体中文 (zh_CN)" },
  { value: "zh_TW", label: "繁體中文 (zh_TW)" },
]

const FALLBACK_TIMEZONES = [
  "UTC",
  "Asia/Jakarta",
  "Asia/Makassar",
  "Asia/Jayapura",
  "Asia/Singapore",
  "Asia/Kuala_Lumpur",
  "Asia/Tokyo",
  "Asia/Seoul",
  "Asia/Shanghai",
  "Asia/Kolkata",
  "Asia/Dubai",
  "Europe/London",
  "Europe/Berlin",
  "Europe/Amsterdam",
  "America/New_York",
  "America/Chicago",
  "America/Los_Angeles",
  "Australia/Sydney",
]

const getTimezoneOptions = () => {
  try {
    const intl = Intl as unknown as {
      supportedValuesOf?: (key: string) => string[]
    }
    const supported =
      typeof intl.supportedValuesOf === "function"
        ? intl.supportedValuesOf("timeZone")
        : []
    return Array.from(new Set([...FALLBACK_TIMEZONES, ...supported]))
  } catch {
    return FALLBACK_TIMEZONES
  }
}

const getDefaultTimezone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Jakarta"
  } catch {
    return "Asia/Jakarta"
  }
}

const generatePassword = () => {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789"
  const values = new Uint32Array(8)
  crypto.getRandomValues(values)
  return Array.from(values, (value) => alphabet[value % alphabet.length]).join(
    ""
  )
}

type UserFormModalProps = {
  mode: "create" | "edit"
  user: SNodeUserOption | null
  onClose: () => void
  onSaved: (user: SNodeUserOption) => Promise<void> | void
}

const UserFormModal = ({ mode, user, onClose, onSaved }: UserFormModalProps) => {
  const editing = mode === "edit" && Boolean(user)
  const [email, setEmail] = useState(user?.email ?? "")
  const [username, setUsername] = useState(user?.username ?? "")
  const [password, setPassword] = useState(editing ? "" : generatePassword())
  const [timezone, setTimezone] = useState(
    user?.timezone || (editing ? "" : getDefaultTimezone())
  )
  const [language, setLanguage] = useState(user?.language || "id")
  const [saving, setSaving] = useState(false)
  const [timezones] = useState(getTimezoneOptions)

  useEffect(() => {
    setEmail(user?.email ?? "")
    setUsername(user?.username ?? "")
    setPassword(editing ? "" : generatePassword())
    setTimezone(user?.timezone || (editing ? "" : getDefaultTimezone()))
    setLanguage(user?.language || "id")
  }, [user, editing])

  const close = () => {
    if (!saving) onClose()
  }

  const handleSubmit = async () => {
    if (!email.trim()) {
      toast.error("Email wajib diisi.")
      return
    }
    if (!username.trim()) {
      toast.error("Username wajib diisi.")
      return
    }
    if (!editing && password.length < 8) {
      toast.error("Password minimal 8 karakter.")
      return
    }
    if (password && password.length < 8) {
      toast.error("Password minimal 8 karakter.")
      return
    }
    setSaving(true)
    try {
      const saved =
        editing && user
          ? await updateSNodeUser(user.id, {
              email: email.trim(),
              username: username.trim(),
              password: password || undefined,
              timezone: timezone || undefined,
              language,
            })
          : await createSNodeUser({
              email: email.trim(),
              username: username.trim(),
              password,
              timezone,
              language,
            })
      toast.success(
        editing
          ? `User ${saved.username} diperbarui.`
          : `User ${saved.username} berhasil dibuat di SNode.`
      )
      await onSaved(saved)
      onClose()
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : editing
            ? "Gagal memperbarui user SNode."
            : "Gagal membuat user SNode."
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <FocusModal
      open
      onOpenChange={(value) => {
        if (!value && !saving) onClose()
      }}
    >
      <FocusModal.Content data-testid="snode-user-modal">
        <FocusModal.Header>
          <FocusModal.Title>
            {editing ? "Edit User SNode" : "Create User SNode"}
          </FocusModal.Title>
        </FocusModal.Header>
        <FocusModal.Body className="flex flex-col gap-y-4 overflow-y-auto p-6">
          <Text size="small" className="text-ui-fg-subtle">
            {editing
              ? "Perbarui informasi akun owner. Kosongkan password jika tidak ingin menggantinya."
              : "Buat akun owner baru langsung di SNode, lalu akun otomatis terpilih sebagai owner server."}
          </Text>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="flex flex-col gap-y-2">
              <Label htmlFor="snode-user-modal-email" className="font-medium">
                Email
              </Label>
              <Input
                id="snode-user-modal-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="nama@contoh.com"
                disabled={saving}
                data-testid="snode-user-modal-email"
              />
            </div>
            <div className="flex flex-col gap-y-2">
              <Label
                htmlFor="snode-user-modal-username"
                className="font-medium"
              >
                Username
              </Label>
              <Input
                id="snode-user-modal-username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder="contoh: budi"
                disabled={saving}
                data-testid="snode-user-modal-username"
              />
            </div>
            <div className="flex flex-col gap-y-2 md:col-span-2">
              <Label
                htmlFor="snode-user-modal-password"
                className="font-medium"
              >
                Password
              </Label>
              <div className="flex items-center gap-2">
                <Input
                  id="snode-user-modal-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder={
                    editing
                      ? "Kosongkan jika tidak diubah"
                      : "Minimal 8 karakter"
                  }
                  disabled={saving}
                  data-testid="snode-user-modal-password"
                />
                <IconButton
                  type="button"
                  variant="transparent"
                  onClick={() => setPassword(generatePassword())}
                  disabled={saving}
                  aria-label="Generate password"
                  title="Generate password 8 karakter"
                  data-testid="snode-user-modal-generate-password"
                >
                  <WandSparkle />
                </IconButton>
              </div>
            </div>
            <div className="flex flex-col gap-y-2">
              <Label className="font-medium">Timezone</Label>
              <Select
                value={timezone || undefined}
                onValueChange={setTimezone}
                disabled={saving}
              >
                <Select.Trigger data-testid="snode-user-modal-timezone">
                  {timezone || "Tidak diubah (tetap)"}
                </Select.Trigger>
                <Select.Content>
                  {timezones.map((zone) => (
                    <Select.Item key={zone} value={zone}>
                      {zone}
                    </Select.Item>
                  ))}
                </Select.Content>
              </Select>
              {editing && (
                <Text size="small" className="text-ui-fg-subtle">
                  Pilih hanya jika ingin mengubah timezone user.
                </Text>
              )}
            </div>
            <div className="flex flex-col gap-y-2">
              <Label className="font-medium">Language</Label>
              <Select
                value={language}
                onValueChange={setLanguage}
                disabled={saving}
              >
                <Select.Trigger data-testid="snode-user-modal-language">
                  {LANGUAGE_OPTIONS.find((item) => item.value === language)
                    ?.label ?? language}
                </Select.Trigger>
                <Select.Content>
                  {LANGUAGE_OPTIONS.map((item) => (
                    <Select.Item key={item.value} value={item.value}>
                      {item.label}
                    </Select.Item>
                  ))}
                </Select.Content>
              </Select>
            </div>
          </div>
        </FocusModal.Body>
        <FocusModal.Footer>
          <Button
            type="button"
            variant="secondary"
            onClick={close}
            disabled={saving}
          >
            Batal
          </Button>
          <Button
            type="button"
            variant="primary"
            onClick={handleSubmit}
            isLoading={saving}
            data-testid="snode-user-modal-submit"
          >
            {editing ? "Simpan Perubahan" : "Create User"}
          </Button>
        </FocusModal.Footer>
      </FocusModal.Content>
    </FocusModal>
  )
}

export default UserFormModal
