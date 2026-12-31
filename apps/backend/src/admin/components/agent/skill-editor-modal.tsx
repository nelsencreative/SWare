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
  createAgentSkill,
  updateAgentSkill,
  type AgentSkill,
} from "../../lib/agent-api"
import MarkdownViewer from "./markdown-viewer"

type SkillEditorModalProps = {
  skill: AgentSkill | null
  onClose: () => void
  onSaved: () => Promise<void> | void
}

const SkillEditorModal = ({
  skill,
  onClose,
  onSaved,
}: SkillEditorModalProps) => {
  const [name, setName] = useState(skill?.name ?? "")
  const [title, setTitle] = useState(skill?.title ?? "")
  const [description, setDescription] = useState(skill?.description ?? "")
  const [content, setContent] = useState(
    skill?.content ??
      `# ${skill?.name?.toUpperCase() ?? "NAMA_SKILL"}.md - Panduan\n\nTulis instruksi markdown untuk Agent di sini.\n\n## Checklist\n- Poin pertama\n- Poin kedua\n\n## Format jawaban\n- Ringkas dan jelas.\n`
  )
  const [isActive, setIsActive] = useState(skill?.is_active ?? true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const normalizedName = name
    .trim()
    .toLowerCase()
    .replace(/^\/+/, "")
    .replace(/\.md$/i, "")
    .replace(/\s+/g, "-")

  const handleSave = async () => {
    const cleanName = normalizedName
    if (!/^[a-z0-9][a-z0-9_-]{1,39}$/.test(cleanName)) {
      setError(
        "Nama skill harus 2-40 karakter: huruf kecil, angka, minus, atau underscore."
      )
      return
    }
    if (title.trim().length < 2) {
      setError("Judul skill minimal 2 karakter.")
      return
    }
    if (!content.trim()) {
      setError("Isi markdown skill wajib diisi.")
      return
    }

    setSaving(true)
    setError(null)
    try {
      if (skill) {
        await updateAgentSkill(skill.id, {
          name: cleanName,
          title: title.trim(),
          description: description.trim(),
          content,
          is_active: isActive,
        })
        toast.success("Skill diperbarui.")
      } else {
        await createAgentSkill({
          name: cleanName,
          title: title.trim(),
          description: description.trim(),
          content,
          is_active: isActive,
        })
        toast.success("Skill ditambahkan.")
      }
      await onSaved()
      onClose()
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal menyimpan skill."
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
      <FocusModal.Content
        className="max-w-[min(1400px,96vw)]!"
        data-testid="skill-editor-modal"
      >
        <FocusModal.Header>
          <FocusModal.Title>
            {skill ? `Edit Skill ${skill.file_name}` : "Tambah Skill Baru"}
          </FocusModal.Title>
        </FocusModal.Header>
        <FocusModal.Body className="overflow-y-auto p-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[360px_1fr]">
            <div className="flex flex-col gap-y-4">
              <div className="flex flex-col gap-y-2">
                <Label htmlFor="skill-name" className="font-medium">
                  Nama slash skill
                </Label>
                <Input
                  id="skill-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="contoh: review"
                  maxLength={40}
                  disabled={saving}
                  data-testid="skill-name-input"
                />
                <Text size="small" className="text-ui-fg-subtle">
                  Ketik{" "}
                  <span className="font-mono">
                    /{normalizedName || "nama"}
                  </span>{" "}
                  di chat untuk memanggil{" "}
                  <span className="font-mono">
                    {normalizedName
                      ? `${normalizedName.toUpperCase()}.md`
                      : "NAMA.md"}
                  </span>
                  .
                </Text>
              </div>

              <div className="flex flex-col gap-y-2">
                <Label htmlFor="skill-title" className="font-medium">
                  Judul skill
                </Label>
                <Input
                  id="skill-title"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="Contoh: Review Produk"
                  maxLength={80}
                  disabled={saving}
                  data-testid="skill-title-input"
                />
              </div>

              <div className="flex flex-col gap-y-2">
                <Label htmlFor="skill-description" className="font-medium">
                  Deskripsi singkat
                </Label>
                <Textarea
                  id="skill-description"
                  rows={3}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Kapan skill ini dipakai Agent?"
                  maxLength={300}
                  disabled={saving}
                  data-testid="skill-description-input"
                />
              </div>

              <div className="flex items-center gap-x-3">
                <Switch
                  checked={isActive}
                  onCheckedChange={setIsActive}
                  id="skill-active"
                  disabled={saving}
                />
                <Label htmlFor="skill-active" className="font-medium">
                  Skill aktif {isActive ? "(ON)" : "(OFF)"}
                </Label>
              </div>

              <div className="flex flex-col gap-y-2 rounded-lg border border-ui-border-base bg-ui-bg-subtle p-3">
                <Text size="small" weight="plus">
                  Catatan penggunaan
                </Text>
                <Text size="small" className="text-ui-fg-subtle">
                  Di ruang chat Overview, admin mengetik slash (mis. /review)
                  lalu Enter atau klik Quick Action untuk menyisipkan token
                  REVIEW.md. Satu pesan bisa berisi beberapa skill. Backend
                  menyisipkan isi markdown skill ke konteks Agent.
                </Text>
              </div>

              {error && (
                <Text
                  size="small"
                  className="text-ui-fg-error"
                  data-testid="skill-editor-error"
                >
                  {error}
                </Text>
              )}
            </div>

            <div className="flex min-w-0 flex-col gap-y-3">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="skill-content" className="font-medium">
                  Isi file markdown
                </Label>
                <Text size="small" className="text-ui-fg-subtle">
                  {content.length}/50000 karakter
                </Text>
              </div>
              <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                <Textarea
                  id="skill-content"
                  value={content}
                  onChange={(event) => setContent(event.target.value)}
                  maxLength={50000}
                  disabled={saving}
                  className="min-h-[460px] resize-y font-mono text-xs leading-relaxed"
                  placeholder="# NAMA.md&#10;&#10;Tulis panduan markdown di sini..."
                  data-testid="skill-content-input"
                />
                <div className="flex min-h-[460px] flex-col rounded-lg border border-ui-border-base bg-ui-bg-subtle">
                  <div className="border-b border-ui-border-base px-3 py-2">
                    <Text size="small" weight="plus">
                      Preview Markdown
                    </Text>
                  </div>
                  <div className="max-h-[560px] flex-1 overflow-y-auto p-4">
                    {content.trim() ? (
                      <MarkdownViewer content={content} />
                    ) : (
                      <Text size="small" className="text-ui-fg-subtle">
                        Preview akan muncul di sini.
                      </Text>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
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
            onClick={handleSave}
            isLoading={saving}
            data-testid="skill-save-button"
          >
            {skill ? "Save Changes" : "Create Skill"}
          </Button>
        </FocusModal.Footer>
      </FocusModal.Content>
    </FocusModal>
  )
}

export default SkillEditorModal
