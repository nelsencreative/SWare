"use client"

import { Pencil, Plus, Trash } from "@medusajs/icons"
import {
  Button,
  FocusModal,
  Input,
  Label,
  Text,
  Textarea,
  toast,
} from "@medusajs/ui"
import { DragEvent, useCallback, useEffect, useMemo, useState } from "react"
import {
  QUICK_REPLY_KIND_LABELS,
  createQuickReply,
  deleteQuickReply,
  listQuickReplies,
  reorderQuickReplies,
  updateQuickReply,
  type AdminQuickReply,
  type QuickReplyKind,
} from "../../lib/quick-replies-api"

type QuickReplySettingsModalProps = {
  kind: QuickReplyKind
  initialEditId?: string | null
  onClose: () => void
  onChanged: (replies: AdminQuickReply[]) => void
}

const GripHandle = () => (
  <svg
    viewBox="0 0 10 16"
    className="h-4 w-3 shrink-0 text-ui-fg-muted"
    fill="currentColor"
    aria-hidden="true"
  >
    <circle cx="2.5" cy="2.5" r="1.4" />
    <circle cx="7.5" cy="2.5" r="1.4" />
    <circle cx="2.5" cy="8" r="1.4" />
    <circle cx="7.5" cy="8" r="1.4" />
    <circle cx="2.5" cy="13.5" r="1.4" />
    <circle cx="7.5" cy="13.5" r="1.4" />
  </svg>
)

const QuickReplySettingsModal = ({
  kind,
  initialEditId = null,
  onClose,
  onChanged,
}: QuickReplySettingsModalProps) => {
  const [replies, setReplies] = useState<AdminQuickReply[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [newTitle, setNewTitle] = useState("")
  const [newContent, setNewContent] = useState("")
  const [creating, setCreating] = useState(false)

  const [editingId, setEditingId] = useState<string | null>(initialEditId)
  const [editTitle, setEditTitle] = useState("")
  const [editContent, setEditContent] = useState("")
  const [savingEdit, setSavingEdit] = useState(false)

  const [dragId, setDragId] = useState<string | null>(null)
  const [dragOverId, setDragOverId] = useState<string | null>(null)
  const [reordering, setReordering] = useState(false)

  const kindLabel = useMemo(() => QUICK_REPLY_KIND_LABELS[kind], [kind])

  const applyReplies = useCallback(
    (next: AdminQuickReply[]) => {
      setReplies(next)
      onChanged(next)
    },
    [onChanged]
  )

  const load = useCallback(
    async (notify = false) => {
      try {
        setError(null)
        const next = await listQuickReplies(kind)
        setReplies(next)
        if (notify) onChanged(next)
        if (initialEditId) {
          const target = next.find((item) => item.id === initialEditId)
          if (target) {
            setEditingId(target.id)
            setEditTitle(target.title)
            setEditContent(target.content)
          }
        }
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Gagal memuat Quick Replies."
        setError(message)
        toast.error(message)
      } finally {
        setLoading(false)
      }
    },
    [kind, initialEditId, onChanged]
  )

  useEffect(() => {
    load()
  }, [kind])

  const handleCreate = async () => {
    const title = newTitle.trim()
    const content = newContent.trim()
    if (title.length < 2) {
      setError("Judul template minimal 2 karakter.")
      return
    }
    if (content.length < 2) {
      setError("Isi template minimal 2 karakter.")
      return
    }
    setCreating(true)
    setError(null)
    try {
      await createQuickReply(kind, title, content)
      setNewTitle("")
      setNewContent("")
      toast.success("Template Quick Replies ditambahkan.")
      await load(true)
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal menambah template."
      setError(message)
      toast.error(message)
    } finally {
      setCreating(false)
    }
  }

  const startEdit = (reply: AdminQuickReply) => {
    setEditingId(reply.id)
    setEditTitle(reply.title)
    setEditContent(reply.content)
    setError(null)
  }

  const cancelEdit = () => {
    setEditingId(null)
    setEditTitle("")
    setEditContent("")
  }

  const handleSaveEdit = async () => {
    if (!editingId) return
    const title = editTitle.trim()
    const content = editContent.trim()
    if (title.length < 2) {
      setError("Judul template minimal 2 karakter.")
      return
    }
    if (content.length < 2) {
      setError("Isi template minimal 2 karakter.")
      return
    }
    setSavingEdit(true)
    setError(null)
    try {
      await updateQuickReply(editingId, title, content)
      toast.success("Template Quick Replies diperbarui.")
      cancelEdit()
      await load(true)
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal memperbarui template."
      setError(message)
      toast.error(message)
    } finally {
      setSavingEdit(false)
    }
  }

  const handleDelete = async (reply: AdminQuickReply) => {
    if (!window.confirm(`Hapus template "${reply.title}"?`)) return
    setError(null)
    try {
      await deleteQuickReply(reply.id)
      if (editingId === reply.id) cancelEdit()
      toast.success("Template Quick Replies dihapus.")
      await load(true)
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal menghapus template."
      setError(message)
      toast.error(message)
    }
  }

  const handleDrop = async (targetId: string) => {
    const sourceId = dragId
    setDragId(null)
    setDragOverId(null)
    if (!sourceId || sourceId === targetId || reordering) return

    const fromIndex = replies.findIndex((item) => item.id === sourceId)
    const toIndex = replies.findIndex((item) => item.id === targetId)
    if (fromIndex < 0 || toIndex < 0) return

    const next = [...replies]
    const [moved] = next.splice(fromIndex, 1)
    next.splice(toIndex, 0, moved)
    applyReplies(next)
    setReordering(true)
    setError(null)
    try {
      const saved = await reorderQuickReplies(
        kind,
        next.map((item) => item.id)
      )
      if (saved.length) applyReplies(saved)
      toast.success("Urutan Quick Replies disimpan.")
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal menyimpan urutan."
      setError(message)
      toast.error(message)
      await load(true)
    } finally {
      setReordering(false)
    }
  }

  const handleDragStart = (
    event: DragEvent<HTMLDivElement>,
    reply: AdminQuickReply
  ) => {
    if (editingId) {
      event.preventDefault()
      return
    }
    setDragId(reply.id)
    event.dataTransfer.effectAllowed = "move"
    event.dataTransfer.setData("text/plain", reply.id)
  }

  const handleDragOver = (
    event: DragEvent<HTMLDivElement>,
    reply: AdminQuickReply
  ) => {
    event.preventDefault()
    if (dragId && dragId !== reply.id && dragOverId !== reply.id) {
      setDragOverId(reply.id)
    }
  }

  return (
    <FocusModal
      open
      onOpenChange={(open) => {
        if (!open && !creating && !savingEdit && !reordering) onClose()
      }}
    >
      <FocusModal.Content data-testid={`quick-replies-settings-modal-${kind}`}>
        <FocusModal.Header>
          <FocusModal.Title>Quick Replies — {kindLabel}</FocusModal.Title>
        </FocusModal.Header>
        <FocusModal.Body className="flex flex-col gap-y-6 overflow-y-auto p-6">
          <div className="flex flex-col gap-y-3 rounded-lg border border-ui-border-base p-4">
            <div>
              <Text size="small" weight="plus">
                Tambah template baru
              </Text>
              <Text size="small" className="text-ui-fg-subtle">
                Template akan muncul pada daftar Quick Replies dan dapat
                disisipkan ke kolom teks.
              </Text>
            </div>
            <div className="flex flex-col gap-y-2">
              <Label htmlFor="quick-reply-new-title" className="font-medium">
                Judul template
              </Label>
              <Input
                id="quick-reply-new-title"
                value={newTitle}
                onChange={(event) => setNewTitle(event.target.value)}
                placeholder="Contoh: Terima kasih"
                maxLength={80}
                disabled={creating}
                data-testid="quick-reply-new-title"
              />
            </div>
            <div className="flex flex-col gap-y-2">
              <Label htmlFor="quick-reply-new-content" className="font-medium">
                Isi template
              </Label>
              <Textarea
                id="quick-reply-new-content"
                rows={3}
                value={newContent}
                onChange={(event) => setNewContent(event.target.value)}
                placeholder="Tulis isi balasan atau catatan cepat..."
                maxLength={1000}
                disabled={creating}
                data-testid="quick-reply-new-content"
              />
            </div>
            <div>
              <Button
                type="button"
                size="small"
                variant="primary"
                onClick={handleCreate}
                isLoading={creating}
                data-testid="quick-reply-create-button"
              >
                <Plus />
                Tambah Template
              </Button>
            </div>
          </div>

          <div className="flex flex-col gap-y-2">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <Text size="small" weight="plus">
                  Daftar template ({replies.length})
                </Text>
                <Text size="small" className="text-ui-fg-subtle">
                  Seret handle di sebelah kiri untuk menyusun urutan tampil.
                </Text>
              </div>
              {reordering && (
                <Text size="small" className="text-ui-fg-subtle">
                  Menyimpan urutan...
                </Text>
              )}
            </div>

            {loading ? (
              <Text size="small" className="text-ui-fg-subtle">
                Memuat Quick Replies...
              </Text>
            ) : replies.length === 0 ? (
              <div className="rounded-lg border border-dashed border-ui-border-strong p-6">
                <Text size="small" className="text-ui-fg-subtle">
                  Belum ada template Quick Replies. Tambahkan template pertama
                  melalui form di atas.
                </Text>
              </div>
            ) : (
              <div
                className="flex flex-col gap-y-2"
                data-testid="quick-reply-settings-list"
              >
                {replies.map((reply) => {
                  const isEditing = editingId === reply.id
                  const isDragging = dragId === reply.id
                  const isDragOver =
                    dragOverId === reply.id && dragId !== reply.id

                  return (
                    <div
                      key={reply.id}
                      draggable={!isEditing && !reordering}
                      onDragStart={(event) => handleDragStart(event, reply)}
                      onDragOver={(event) => handleDragOver(event, reply)}
                      onDragLeave={() => {
                        if (dragOverId === reply.id) setDragOverId(null)
                      }}
                      onDrop={(event) => {
                        event.preventDefault()
                        handleDrop(reply.id)
                      }}
                      onDragEnd={() => {
                        setDragId(null)
                        setDragOverId(null)
                      }}
                      className={`flex items-start gap-3 rounded-lg border bg-ui-bg-component p-3 transition-colors ${
                        isDragOver
                          ? "border-ui-border-interactive"
                          : "border-ui-border-base"
                      } ${isDragging ? "opacity-50" : ""}`}
                      data-testid={`quick-reply-settings-item-${reply.id}`}
                    >
                      <div
                        className={`mt-1 flex h-8 w-6 shrink-0 items-center justify-center rounded ${
                          isEditing
                            ? "cursor-not-allowed opacity-40"
                            : "cursor-grab active:cursor-grabbing"
                        }`}
                        title="Seret untuk mengubah urutan"
                        aria-label="Seret untuk mengubah urutan"
                        data-testid={`quick-reply-drag-${reply.id}`}
                      >
                        <GripHandle />
                      </div>

                      <div className="min-w-0 flex-1">
                        {isEditing ? (
                          <div className="flex flex-col gap-y-2">
                            <Input
                              value={editTitle}
                              onChange={(event) =>
                                setEditTitle(event.target.value)
                              }
                              placeholder="Judul template"
                              maxLength={80}
                              disabled={savingEdit}
                              data-testid="quick-reply-edit-title"
                            />
                            <Textarea
                              rows={3}
                              value={editContent}
                              onChange={(event) =>
                                setEditContent(event.target.value)
                              }
                              placeholder="Isi template"
                              maxLength={1000}
                              disabled={savingEdit}
                              data-testid="quick-reply-edit-content"
                            />
                            <div className="flex items-center gap-x-2">
                              <Button
                                type="button"
                                size="small"
                                variant="primary"
                                onClick={handleSaveEdit}
                                isLoading={savingEdit}
                                data-testid="quick-reply-edit-save"
                              >
                                Simpan
                              </Button>
                              <Button
                                type="button"
                                size="small"
                                variant="secondary"
                                onClick={cancelEdit}
                                disabled={savingEdit}
                              >
                                Batal
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <Text size="small" className="font-medium">
                              {reply.title}
                            </Text>
                            <Text
                              size="small"
                              className="mt-1 whitespace-pre-wrap break-words text-ui-fg-subtle"
                            >
                              {reply.content}
                            </Text>
                          </>
                        )}
                      </div>

                      {!isEditing && (
                        <div className="flex shrink-0 items-center gap-x-1">
                          <Button
                            type="button"
                            size="small"
                            variant="transparent"
                            onClick={() => startEdit(reply)}
                            disabled={reordering}
                            aria-label={`Edit ${reply.title}`}
                            data-testid={`quick-reply-settings-edit-${reply.id}`}
                          >
                            <Pencil />
                          </Button>
                          <Button
                            type="button"
                            size="small"
                            variant="transparent"
                            onClick={() => handleDelete(reply)}
                            disabled={reordering}
                            aria-label={`Hapus ${reply.title}`}
                            data-testid={`quick-reply-settings-delete-${reply.id}`}
                          >
                            <Trash />
                          </Button>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}

            {error && (
              <Text size="small" className="text-ui-fg-error" data-testid="quick-reply-error">
                {error}
              </Text>
            )}
          </div>
        </FocusModal.Body>
        <FocusModal.Footer>
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            disabled={creating || savingEdit || reordering}
            data-testid="quick-replies-settings-close"
          >
            Tutup
          </Button>
        </FocusModal.Footer>
      </FocusModal.Content>
    </FocusModal>
  )
}

export default QuickReplySettingsModal
