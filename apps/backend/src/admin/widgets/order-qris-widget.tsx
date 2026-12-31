import { defineWidgetConfig } from "@medusajs/admin-sdk"
import {
  Badge,
  Button,
  Container,
  FocusModal,
  Heading,
  Select,
  Text,
  Textarea,
  toast,
} from "@medusajs/ui"
import { useCallback, useEffect, useState } from "react"
import {
  adminQrisFetch,
  formatWibDateTime,
  type AdminQrisHistory,
  type AdminQrisPayment,
} from "../lib/qris-api"
import QuickReplyPicker from "../components/quick-replies/quick-reply-picker"

type OrderLike = {
  id: string
  display_id?: number | string | null
  currency_code?: string | null
}

type StatusValue = "PENDING" | "CONFIRMED" | "COMPLETED" | "CANCELED" | "REJECTED"

const statusColor = (status: string) => {
  switch (status) {
    case "CONFIRMED":
      return "green" as const
    case "COMPLETED":
      return "green" as const
    case "REJECTED":
      return "red" as const
    case "EXPIRED":
      return "red" as const
    case "CANCELED":
      return "grey" as const
    default:
      return "orange" as const
  }
}

const statusLabel = (status: string) => {
  switch (status) {
    case "PENDING":
      return "Pending"
    case "CONFIRMED":
      return "Confirmed"
    case "COMPLETED":
      return "Completed"
    case "CANCELED":
      return "Canceled"
    case "REJECTED":
      return "Rejected"
    case "EXPIRED":
      return "Expired"
    default:
      return status
  }
}

const formatAmount = (amount: number | string, currency: string) => {
  const numeric = Number(amount)

  if (!Number.isFinite(numeric)) {
    return `${amount} ${currency.toUpperCase()}`
  }

  try {
    return `${new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: currency.toUpperCase(),
      maximumFractionDigits: currency.toLowerCase() === "idr" ? 0 : 2,
    }).format(numeric)} (${currency.toUpperCase()})`
  } catch {
    return `${numeric} ${currency.toUpperCase()}`
  }
}

const OrderQrisWidget = ({ data }: { data: OrderLike }) => {
  const [payment, setPayment] = useState<AdminQrisPayment | null>(null)
  const [history, setHistory] = useState<AdminQrisHistory[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [selectedStatus, setSelectedStatus] = useState<StatusValue>("PENDING")
  const [reason, setReason] = useState("")
  const [statusNote, setStatusNote] = useState("")
  const [noteDraft, setNoteDraft] = useState("")
  const [savingNote, setSavingNote] = useState(false)
  const [clearingNote, setClearingNote] = useState(false)
  const [proofOpen, setProofOpen] = useState(false)
  const [proofUrl, setProofUrl] = useState<string | null>(null)
  const [proofLoading, setProofLoading] = useState(false)
  const [proofError, setProofError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)

    try {
      const result = await adminQrisFetch<{
        payment: AdminQrisPayment | null
        history: AdminQrisHistory[]
      }>(`/admin/qris/orders/${data.id}`)

      setPayment(result.payment)
      setHistory(result.history ?? [])
      setNoteDraft(result.payment?.admin_note ?? "")

      if (
        result.payment &&
        ["PENDING", "CONFIRMED", "COMPLETED", "CANCELED", "REJECTED"].includes(
          result.payment.status
        )
      ) {
        setSelectedStatus(result.payment.status as StatusValue)
      }
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to load QRIS payment."
      )
    } finally {
      setLoading(false)
    }
  }, [data.id])

  useEffect(() => {
    load()
  }, [load])

  const closeProof = () => {
    setProofOpen(false)
    setProofError(null)
    setProofLoading(false)
    if (proofUrl) {
      URL.revokeObjectURL(proofUrl)
      setProofUrl(null)
    }
  }

  const openProof = async () => {
    setProofOpen(true)
    setProofLoading(true)
    setProofError(null)

    try {
      const response = await fetch(`/admin/qris/orders/${data.id}/proof`, {
        credentials: "include",
      })

      if (!response.ok) {
        const payload = (await response.json().catch(() => ({}))) as {
          message?: string
        }
        throw new Error(payload.message || "Gagal memuat bukti transfer.")
      }

      const blob = await response.blob()
      setProofUrl(URL.createObjectURL(blob))
    } catch (err) {
      setProofError(
        err instanceof Error ? err.message : "Gagal memuat bukti transfer."
      )
    } finally {
      setProofLoading(false)
    }
  }

  const handleSaveNote = async () => {
    if (!payment) {
      return
    }

    const trimmed = noteDraft.trim()

    if (!trimmed) {
      toast.error(
        "Isi catatan terlebih dahulu, atau gunakan tombol Hapus catatan."
      )
      return
    }

    setSavingNote(true)

    try {
      await adminQrisFetch(`/admin/qris/orders/${data.id}/note`, {
        method: "POST",
        body: JSON.stringify({ note: trimmed }),
      })
      toast.success("Catatan pelanggan disimpan.")
      await load()
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal menyimpan catatan."
      )
    } finally {
      setSavingNote(false)
    }
  }

  const handleClearNote = async () => {
    if (!payment?.admin_note) {
      return
    }

    if (
      !window.confirm("Hapus catatan pelanggan untuk order ini?")
    ) {
      return
    }

    setClearingNote(true)

    try {
      await adminQrisFetch(`/admin/qris/orders/${data.id}/note`, {
        method: "POST",
        body: JSON.stringify({ note: null }),
      })
      toast.success("Catatan pelanggan dihapus.")
      await load()
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal menghapus catatan."
      )
    } finally {
      setClearingNote(false)
    }
  }

  const handleSave = async () => {
    if (!payment) {
      return
    }

    if (selectedStatus === "REJECTED" && reason.trim().length === 0) {
      toast.error("A rejection reason is required.")
      return
    }

    setSaving(true)

    try {
      const statusNoteTrimmed = statusNote.trim()
      const includeStatusNote =
        (selectedStatus === "CONFIRMED" ||
          selectedStatus === "COMPLETED" ||
          selectedStatus === "CANCELED") &&
        statusNoteTrimmed.length > 0

      await adminQrisFetch(`/admin/qris/orders/${data.id}/status`, {
        method: "POST",
        body: JSON.stringify({
          status: selectedStatus,
          reason: selectedStatus === "REJECTED" ? reason.trim() : undefined,
          admin_note: includeStatusNote ? statusNoteTrimmed : undefined,
        }),
      })

      if (!includeStatusNote) {
        const trimmedNote = noteDraft.trim()
        if (trimmedNote && trimmedNote !== (payment.admin_note ?? "")) {
          await adminQrisFetch(`/admin/qris/orders/${data.id}/note`, {
            method: "POST",
            body: JSON.stringify({ note: trimmedNote }),
          })
        }
      }

      toast.success("QRIS payment status updated.")
      setReason("")
      setStatusNote("")
      await load()
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update payment status."
      )
      await load()
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <Container className="p-4">
        <Text size="small">Loading QRIS payment...</Text>
      </Container>
    )
  }

  if (!payment) {
    return (
      <Container className="divide-y p-0">
        <div className="px-6 py-4">
          <Heading level="h2">QRIS Payment</Heading>
          <Text className="text-ui-fg-subtle" size="small">
            No QRIS payment record exists for this order.
          </Text>
        </div>
      </Container>
    )
  }

  return (
    <Container className="divide-y p-0">
      <div className="flex items-center justify-between gap-4 px-6 py-4">
        <div>
          <Heading level="h2">QRIS Payment</Heading>
          <Text className="text-ui-fg-subtle" size="small">
            Manual QRIS payment status and history.
          </Text>
        </div>
        <div className="flex items-center gap-x-2">
          {payment.has_payment_proof && (
            <Button
              size="small"
              variant="secondary"
              onClick={openProof}
              data-testid="see-proof-button"
            >
              See Proof
            </Button>
          )}
          <Badge color={statusColor(payment.status)} size="small">
            {payment.status}
          </Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 px-6 py-5 md:grid-cols-2">
        <div>
          <Text size="small" className="text-ui-fg-subtle">
            Payment amount
          </Text>
          <Text size="small" className="font-medium">
            {formatAmount(payment.amount_snapshot, payment.currency_code)}
          </Text>
        </div>
        <div>
          <Text size="small" className="text-ui-fg-subtle">
            Expiration time
          </Text>
          <Text size="small">{formatWibDateTime(payment.expires_at)}</Text>
        </div>
        <div>
          <Text size="small" className="text-ui-fg-subtle">
            Created
          </Text>
          <Text size="small">{formatWibDateTime(payment.created_at)}</Text>
        </div>
        <div>
          <Text size="small" className="text-ui-fg-subtle">
            Confirmed
          </Text>
          <Text size="small">{formatWibDateTime(payment.confirmed_at)}</Text>
        </div>
        <div>
          <Text size="small" className="text-ui-fg-subtle">
            Completed
          </Text>
          <Text size="small">{formatWibDateTime(payment.completed_at)}</Text>
        </div>
        <div>
          <Text size="small" className="text-ui-fg-subtle">
            Canceled
          </Text>
          <Text size="small">{formatWibDateTime(payment.canceled_at)}</Text>
        </div>
        <div>
          <Text size="small" className="text-ui-fg-subtle">
            Rejected
          </Text>
          <Text size="small">{formatWibDateTime(payment.rejected_at)}</Text>
        </div>
        <div>
          <Text size="small" className="text-ui-fg-subtle">
            Expired
          </Text>
          <Text size="small">{formatWibDateTime(payment.expired_at)}</Text>
        </div>
        <div>
          <Text size="small" className="text-ui-fg-subtle">
            Customer payment confirmation
          </Text>
          <Text size="small">
            {formatWibDateTime(payment.payment_confirmation_at)}
          </Text>
        </div>
        <div>
          <Text size="small" className="text-ui-fg-subtle">
            Payment proof
          </Text>
          <Text size="small">
            {payment.has_payment_proof
              ? `${payment.payment_proof_name || "Uploaded"} (${payment.payment_proof_uploaded_at ? formatWibDateTime(payment.payment_proof_uploaded_at) : "-"})`
              : "Belum ada bukti transfer"}
          </Text>
        </div>
        <div>
          <Text size="small" className="text-ui-fg-subtle">
            Customer note
          </Text>
          <Text size="small" className="whitespace-pre-wrap">
            {payment.customer_note || "-"}
          </Text>
        </div>
        <div className="md:col-span-2">
          <Text size="small" className="text-ui-fg-subtle">
            Rejection note
          </Text>
          <Text size="small" className="whitespace-pre-wrap">
            {payment.rejection_note || "-"}
          </Text>
        </div>
      </div>

      <div className="flex flex-col gap-y-3 px-6 py-5">
        <div>
          <Text size="small" className="font-medium">
            Catatan untuk pelanggan
          </Text>
          <Text size="small" className="text-ui-fg-subtle">
            Catatan ini terlihat oleh pelanggan di halaman detail order,
            terlepas dari status pembayaran.
          </Text>
        </div>
        {payment.admin_note && (
          <div
            className="border border-ui-border-base p-3"
            data-testid="current-admin-note"
          >
            <Text size="small" className="text-ui-fg-subtle">
              Catatan aktif
            </Text>
            <Text size="small" className="whitespace-pre-wrap">
              {payment.admin_note}
            </Text>
          </div>
        )}
        <Textarea
          rows={3}
          placeholder="Tulis catatan atau instruksi untuk pelanggan..."
          value={noteDraft}
          onChange={(event) => setNoteDraft(event.target.value)}
          data-testid="admin-note-textarea"
        />
        <QuickReplyPicker
          kind="order_note"
          onInsert={(content) =>
            setNoteDraft((current) =>
              current.trim() ? `${current.trim()}\n${content}` : content
            )
          }
        />
        <div className="flex items-center gap-x-3">
          <Button
            size="small"
            variant="secondary"
            onClick={handleSaveNote}
            isLoading={savingNote}
            disabled={!noteDraft.trim() || noteDraft.trim() === (payment.admin_note ?? "")}
          >
            Simpan catatan
          </Button>
          {payment.admin_note && (
            <Button
              size="small"
              variant="secondary"
              onClick={handleClearNote}
              isLoading={clearingNote}
            >
              Hapus catatan
            </Button>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-y-3 px-6 py-5">
        <Text size="small" className="font-medium">
          Update payment status
        </Text>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-[220px_1fr_auto] md:items-start">
          <Select
            value={selectedStatus}
            onValueChange={(value) => setSelectedStatus(value as StatusValue)}
          >
            <Select.Trigger>
              <Select.Value placeholder="Select status" />
            </Select.Trigger>
            <Select.Content>
              <Select.Item value="PENDING">Pending</Select.Item>
              <Select.Item value="CONFIRMED">Confirmed</Select.Item>
              <Select.Item value="COMPLETED">Completed</Select.Item>
              <Select.Item value="CANCELED">Canceled</Select.Item>
              <Select.Item value="REJECTED">Rejected</Select.Item>
            </Select.Content>
          </Select>

          {selectedStatus === "REJECTED" ? (
            <div className="flex flex-col gap-y-2">
              <Textarea
                rows={2}
                placeholder="Rejection reason (required, visible to customer)"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                data-testid="status-rejection-note-textarea"
              />
              <Text size="small" className="text-ui-fg-subtle">
                Alasan penolakan wajib diisi dan terlihat oleh pelanggan.
              </Text>
            </div>
          ) : selectedStatus === "CONFIRMED" ||
            selectedStatus === "COMPLETED" ||
            selectedStatus === "CANCELED" ? (
            <div className="flex flex-col gap-y-2">
              <Textarea
                rows={2}
                placeholder="Catatan untuk pelanggan (opsional, terlihat oleh pelanggan)"
                value={statusNote}
                onChange={(event) => setStatusNote(event.target.value)}
                data-testid="status-admin-note-textarea"
              />
              <Text size="small" className="text-ui-fg-subtle">
                Catatan disimpan bersama perubahan status ke{" "}
                {statusLabel(selectedStatus)}. Kosongkan untuk mempertahankan
                catatan sebelumnya.
              </Text>
            </div>
          ) : (
            <Text size="small" className="text-ui-fg-subtle">
              Current status: {statusLabel(payment.status)}. Only valid transitions
              are allowed.
            </Text>
          )}

          <Button
            size="small"
            onClick={handleSave}
            isLoading={saving}
            disabled={selectedStatus === payment.status}
          >
            Update status
          </Button>
        </div>
      </div>

      <div className="px-6 py-5">
        <Text size="small" className="mb-2 font-medium">
          Status history
        </Text>        {history.length === 0 ? (
          <Text size="small" className="text-ui-fg-subtle">
            No history recorded.
          </Text>
        ) : (
          <div className="flex flex-col gap-y-2">
            {history.map((entry) => (
              <div
                key={entry.id}
                className="flex flex-col gap-y-1 border-b border-ui-border-base pb-2 last:border-b-0"
              >
                <Text size="small">
                  {entry.previous_status ?? "-"} â†’ {entry.new_status}
                </Text>
                <Text size="small" className="text-ui-fg-subtle">
                  {entry.actor}
                  {entry.actor_id ? ` (${entry.actor_id})` : ""} Â·{" "}
                  {formatWibDateTime(entry.created_at)}
                </Text>
                {entry.reason && (
                  <Text size="small" className="text-ui-fg-subtle">
                    Reason: {entry.reason}
                  </Text>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <FocusModal
        open={proofOpen}
        onOpenChange={(open) => {
          if (!open) {
            closeProof()
          }
        }}
      >
        <FocusModal.Content
          overlayProps={{ className: "bg-black/70 backdrop-blur-md" }}
          className="inset-4 flex items-center justify-center border-0 bg-transparent p-0 shadow-none outline-none"
        >
          <FocusModal.Title className="sr-only">
            Payment Proof
          </FocusModal.Title>
          <div className="flex max-h-full max-w-full flex-col items-center justify-center gap-4 p-4 small:p-8">
            {proofLoading && (
              <Text size="small" className="text-ui-fg-base">
                Memuat bukti transfer...
              </Text>
            )}
            {!proofLoading && proofError && (
              <Text size="small" className="text-ui-fg-error">
                {proofError}
              </Text>
            )}
            {!proofLoading && proofUrl && (
              <img
                src={proofUrl}
                alt="Payment proof"
                className="max-h-[75vh] max-w-[85vw] object-contain"
                data-testid="payment-proof-image"
              />
            )}
            <Button
              size="small"
              variant="secondary"
              onClick={closeProof}
              data-testid="close-proof-button"
            >
              Close
            </Button>
          </div>
        </FocusModal.Content>
      </FocusModal>
    </Container>
  )
}

export const config = defineWidgetConfig({
  zone: "order.details.after",
})

export default OrderQrisWidget
