import { ChatBubbleLeftRight, Trash } from "@medusajs/icons"
import { defineRouteConfig } from "@medusajs/admin-sdk"
import {
  Badge,
  Button,
  Container,
  FocusModal,
  Heading,
  Prompt,
  Table,
  Text,
  Textarea,
  toast,
} from "@medusajs/ui"
import { useCallback, useEffect, useState } from "react"
import {
  adminFeedbackFetch,
  formatFeedbackDate,
  type AdminTestimonial,
} from "../../lib/feedback-api"
import QuickReplyPicker from "../../components/quick-replies/quick-reply-picker"

const TestimoniPage = () => {
  const [loading, setLoading] = useState(true)
  const [items, setItems] = useState<AdminTestimonial[]>([])
  const [editing, setEditing] = useState<AdminTestimonial | null>(null)
  const [replyDraft, setReplyDraft] = useState("")
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState<AdminTestimonial | null>(null)
  const [deleteBusy, setDeleteBusy] = useState(false)
  const [replyError, setReplyError] = useState<string | null>(null)

  const loadData = useCallback(async () => {
    try {
      const data = await adminFeedbackFetch<{
        testimonials: AdminTestimonial[]
      }>("/admin/testimonials")
      setItems(data.testimonials ?? [])
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal memuat testimoni."
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  const openReply = (item: AdminTestimonial) => {
    setReplyError(null)
    setReplyDraft(item.admin_reply ?? "")
    setEditing(item)
  }

  const saveReply = async () => {
    if (!editing) return
    setSaving(true)
    setReplyError(null)
    try {
      await adminFeedbackFetch(`/admin/testimonials/${editing.id}/reply`, {
        method: "POST",
        body: JSON.stringify({ reply: replyDraft }),
      })
      toast.success(replyDraft.trim() ? "Balasan disimpan." : "Balasan dihapus.")
      setEditing(null)
      await loadData()
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal menyimpan balasan."
      setReplyError(message)
      toast.error(message)
    } finally {
      setSaving(false)
    }
  }

  const confirmDelete = async () => {
    if (!deleting) return
    setDeleteBusy(true)
    try {
      await adminFeedbackFetch(`/admin/testimonials/${deleting.id}`, {
        method: "DELETE",
      })
      toast.success("Testimoni dihapus.")
      setDeleting(null)
      await loadData()
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal menghapus testimoni."
      )
    } finally {
      setDeleteBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-y-4" data-testid="testimoni-admin-page">
      <Container className="divide-y p-0">
        <div className="flex flex-col gap-3 px-6 py-5 md:flex-row md:items-center md:justify-between">
          <div>
            <Heading level="h1">Testimoni</Heading>
            <Text size="small" className="text-ui-fg-subtle">
              Daftar testimoni dari customer yang mengirim setelah pesanan
              berstatus Completed. Admin dapat membalas atau menghapus
              testimoni.
            </Text>
          </div>
          <Badge size="small" color="grey">
            {items.length} testimoni
          </Badge>
        </div>

        <div className="border-b border-ui-border-base px-6 py-3 md:hidden">
          <Text size="small" className="text-ui-fg-subtle">
            Geser tabel ke kiri atau kanan untuk melihat semua kolom.
          </Text>
        </div>

        <div className="overflow-x-auto">
          {loading ? (
            <div className="p-6">
              <Text size="small">Memuat testimoni...</Text>
            </div>
          ) : items.length === 0 ? (
            <div className="p-6">
              <Text size="small" className="text-ui-fg-subtle">
                Belum ada testimoni dari customer.
              </Text>
            </div>
          ) : (
            <Table className="min-w-[980px]" data-testid="testimoni-table">
              <Table.Header>
                <Table.Row>
                  <Table.HeaderCell className="whitespace-nowrap">Nama</Table.HeaderCell>
                  <Table.HeaderCell className="whitespace-nowrap">Rating</Table.HeaderCell>
                  <Table.HeaderCell className="whitespace-nowrap">Testimoni</Table.HeaderCell>
                  <Table.HeaderCell className="whitespace-nowrap">Tanggal</Table.HeaderCell>
                  <Table.HeaderCell className="whitespace-nowrap">Balasan Admin</Table.HeaderCell>
                  <Table.HeaderCell className="whitespace-nowrap">Actions</Table.HeaderCell>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {items.map((item) => (
                  <Table.Row key={item.id} data-testid={`testimoni-row-${item.id}`}>
                    <Table.Cell className="whitespace-nowrap">
                      <Text size="small" className="font-medium">
                        {item.customer_name}
                      </Text>
                    </Table.Cell>
                    <Table.Cell className="whitespace-nowrap">
                      <Text size="small">{item.rating}/5</Text>
                    </Table.Cell>
                    <Table.Cell>
                      <Text size="small" className="max-w-[260px] whitespace-pre-wrap">
                        {item.message}
                      </Text>
                    </Table.Cell>
                    <Table.Cell className="whitespace-nowrap">
                      <Text size="small">{formatFeedbackDate(item.created_at)}</Text>
                    </Table.Cell>
                    <Table.Cell>
                      {item.admin_reply ? (
                        <div className="max-w-[260px]">
                          <Text size="small" className="whitespace-pre-wrap">
                            {item.admin_reply}
                          </Text>
                          <Text size="small" className="text-ui-fg-subtle">
                            {item.admin_reply_by || "Admin"} ·{" "}
                            {formatFeedbackDate(item.admin_reply_at)}
                          </Text>
                        </div>
                      ) : (
                        <Text size="small" className="text-ui-fg-subtle">
                          Belum dibalas
                        </Text>
                      )}
                    </Table.Cell>
                    <Table.Cell className="whitespace-nowrap">
                      <div className="flex items-center gap-x-1 whitespace-nowrap">
                        <Button
                          size="small"
                          variant="secondary"
                          onClick={() => openReply(item)}
                          data-testid={`testimoni-reply-${item.id}`}
                        >
                          {item.admin_reply ? "Edit balasan" : "Balas"}
                        </Button>
                        <Button
                          size="small"
                          variant="transparent"
                          onClick={() => setDeleting(item)}
                          data-testid={`testimoni-delete-${item.id}`}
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

      <FocusModal
        open={!!editing}
        onOpenChange={(open) => {
          if (!open && !saving) setEditing(null)
        }}
      >
        <FocusModal.Content>
          <FocusModal.Header>
            <FocusModal.Title>
              Balas testimoni {editing?.customer_name}
            </FocusModal.Title>
          </FocusModal.Header>
          <FocusModal.Body className="flex flex-col gap-y-4 overflow-y-auto p-6">
            {editing && (
              <div className="border border-ui-border-base bg-ui-bg-subtle p-4">
                <Text size="small" className="font-medium">
                  {editing.customer_name} · {editing.rating}/5
                </Text>
                <Text size="small" className="mt-1 whitespace-pre-wrap">
                  {editing.message}
                </Text>
              </div>
            )}
            <div className="flex flex-col gap-y-2">
              <Text size="small" className="font-medium">
                Balasan admin
              </Text>
              <Textarea
                rows={5}
                value={replyDraft}
                onChange={(event) => setReplyDraft(event.target.value)}
                placeholder="Tulis balasan untuk testimoni ini..."
                data-testid="testimoni-reply-textarea"
              />
              <QuickReplyPicker
                kind="testimonial"
                onInsert={(content) =>
                  setReplyDraft((current) =>
                    current.trim() ? `${current.trim()}\n${content}` : content
                  )
                }
              />
              <Text size="small" className="text-ui-fg-subtle">
                Kosongkan lalu simpan untuk menghapus balasan. Balasan tampil
                di halaman Testimoni customer (tidak tampil di preview home).
              </Text>
              {replyError && (
                <Text size="small" className="text-ui-fg-error">
                  {replyError}
                </Text>
              )}
            </div>
          </FocusModal.Body>
          <FocusModal.Footer>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setEditing(null)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={saveReply}
              isLoading={saving}
              data-testid="testimoni-reply-save"
            >
              Save
            </Button>
          </FocusModal.Footer>
        </FocusModal.Content>
      </FocusModal>

      <Prompt
        open={!!deleting}
        onOpenChange={(open) => {
          if (!open && !deleteBusy) setDeleting(null)
        }}
      >
        <Prompt.Content>
          <Prompt.Header>
            <Prompt.Title>Hapus testimoni?</Prompt.Title>
            <Prompt.Description>
              Testimoni dari {deleting?.customer_name} akan dihapus permanen
              dan tidak tampil lagi di halaman Testimoni maupun home.
            </Prompt.Description>
          </Prompt.Header>
          <Prompt.Footer>
            <Prompt.Cancel disabled={deleteBusy}>Batal</Prompt.Cancel>
            <Prompt.Action
              onClick={confirmDelete}
              disabled={deleteBusy}
              data-testid="testimoni-delete-confirm"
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
  label: "Testimoni",
  icon: ChatBubbleLeftRight,
})

export default TestimoniPage
