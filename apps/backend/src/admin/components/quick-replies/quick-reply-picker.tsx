"use client"

import { Pencil, Trash } from "@medusajs/icons"
import { Button, Text, toast } from "@medusajs/ui"
import { useCallback, useEffect, useState } from "react"
import {
  deleteQuickReply,
  listQuickReplies,
  type AdminQuickReply,
  type QuickReplyKind,
} from "../../lib/quick-replies-api"
import QuickReplySettingsModal from "./quick-reply-settings-modal"

type QuickReplyPickerProps = {
  kind: QuickReplyKind
  onInsert: (content: string) => void
  className?: string
}

const QuickReplyPicker = ({
  kind,
  onInsert,
  className,
}: QuickReplyPickerProps) => {
  const [replies, setReplies] = useState<AdminQuickReply[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [initialEditId, setInitialEditId] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      setError(null)
      const next = await listQuickReplies(kind)
      setReplies(next)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat Quick Replies."
      )
    } finally {
      setLoading(false)
    }
  }, [kind])

  useEffect(() => {
    load()
  }, [load])

  const handleDelete = async (reply: AdminQuickReply) => {
    if (!window.confirm(`Hapus template "${reply.title}"?`)) return
    setError(null)
    try {
      await deleteQuickReply(reply.id)
      toast.success("Template Quick Replies dihapus.")
      await load()
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal menghapus template."
      setError(message)
      toast.error(message)
    }
  }

  const openSettings = (editId: string | null = null) => {
    setInitialEditId(editId)
    setSettingsOpen(true)
  }

  return (
    <div
      className={`flex flex-col gap-y-2 rounded-lg border border-ui-border-base bg-ui-bg-subtle p-3 ${
        className ?? ""
      }`}
      data-testid={`quick-replies-picker-${kind}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <Text size="small" weight="plus">
            Quick Replies
          </Text>
          <Text size="small" className="text-ui-fg-subtle">
            Klik template untuk menyisipkan teks ke kolom di atas.
          </Text>
        </div>
        <Button
          type="button"
          size="small"
          variant="secondary"
          onClick={() => openSettings(null)}
          data-testid="quick-replies-settings-button"
        >
          Settings
        </Button>
      </div>

      {loading ? (
        <Text size="small" className="text-ui-fg-subtle">
          Memuat Quick Replies...
        </Text>
      ) : replies.length === 0 ? (
        <Text size="small" className="text-ui-fg-subtle">
          Belum ada template Quick Replies. Klik Settings untuk membuat
          template baru.
        </Text>
      ) : (
        <div
          className="flex flex-col gap-y-2"
          data-testid="quick-replies-list"
        >
          {replies.map((reply) => (
            <div
              key={reply.id}
              className="flex items-start gap-2 rounded-md border border-ui-border-base bg-ui-bg-component p-2"
              data-testid={`quick-reply-item-${reply.id}`}
            >
              <button
                type="button"
                onClick={() => onInsert(reply.content)}
                className="min-w-0 flex-1 rounded p-1 text-left transition-colors hover:bg-ui-bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-border-interactive"
                data-testid={`quick-reply-insert-${reply.id}`}
              >
                <Text size="small" weight="plus">
                  {reply.title}
                </Text>
                <Text
                  size="small"
                  className="mt-1 line-clamp-2 whitespace-pre-wrap break-words text-ui-fg-subtle"
                >
                  {reply.content}
                </Text>
              </button>
              <div className="flex shrink-0 items-center gap-x-1">
                <Button
                  type="button"
                  size="small"
                  variant="transparent"
                  onClick={() => openSettings(reply.id)}
                  aria-label={`Edit ${reply.title}`}
                  data-testid={`quick-reply-edit-${reply.id}`}
                >
                  <Pencil />
                </Button>
                <Button
                  type="button"
                  size="small"
                  variant="transparent"
                  onClick={() => handleDelete(reply)}
                  aria-label={`Hapus ${reply.title}`}
                  data-testid={`quick-reply-delete-${reply.id}`}
                >
                  <Trash />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {error && (
        <Text size="small" className="text-ui-fg-error">
          {error}
        </Text>
      )}

      {settingsOpen && (
        <QuickReplySettingsModal
          kind={kind}
          initialEditId={initialEditId}
          onClose={() => {
            setSettingsOpen(false)
            setInitialEditId(null)
          }}
          onChanged={(next) => setReplies(next)}
        />
      )}
    </div>
  )
}

export default QuickReplyPicker
