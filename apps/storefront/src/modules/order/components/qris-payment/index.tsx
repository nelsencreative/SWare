"use client"

import { convertToLocale } from "@lib/util/money"
import {
  formatWibDateTime,
  type StoreQrisPayment,
  type StoreQrisStatus,
} from "@lib/util/qris"
import { cancelQrisOrder, confirmQrisPayment } from "@lib/data/qris"
import { HttpTypes } from "@medusajs/types"
import { Badge, Button, Heading, Text, clx } from "@modules/common/components/ui"
import { useRouter } from "next/navigation"
import React, { useEffect, useRef, useState } from "react"

type QrisPaymentProps = {
  order: HttpTypes.StoreOrder
  payment: StoreQrisPayment | null
}

const STATUS_META: Record<
  StoreQrisStatus,
  {
    label: string
    badge: "orange" | "green" | "red" | "grey"
    message: string
  }
> = {
  PENDING: {
    label: "Pending",
    badge: "orange",
    message:
      "Waiting for payment confirmation. An administrator will verify your payment.",
  },
  CONFIRMED: {
    label: "Confirmed",
    badge: "green",
    message: "Payment has been confirmed. Your order is being processed.",
  },
  COMPLETED: {
    label: "Completed",
    badge: "green",
    message: "Order completed. Thank you for shopping with SWare.",
  },
  CANCELED: {
    label: "Canceled",
    badge: "grey",
    message: "This order and its payment were canceled.",
  },
  REJECTED: {
    label: "Rejected",
    badge: "red",
    message:
      "The administrator rejected this payment. See the rejection reason below.",
  },
  EXPIRED: {
    label: "Expired",
    badge: "grey",
    message:
      "The payment deadline has passed and this payment is no longer active.",
  },
}

const formatRemaining = (ms: number | null): string => {
  if (ms === null) {
    return "--:--:--"
  }

  const totalSeconds = Math.max(0, Math.floor(ms / 1000))
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60

  return [hours, minutes, seconds]
    .map((value) => String(value).padStart(2, "0"))
    .join(":")
}

const getRemaining = (expiresAt: string) =>
  Math.max(0, new Date(expiresAt).getTime() - Date.now())

const QrisPayment = ({ order, payment }: QrisPaymentProps) => {
  const router = useRouter()
  const refreshed = useRef(false)
  const [remainingMs, setRemainingMs] = useState<number | null>(null)
  const [cancelling, setCancelling] = useState(false)
  const [cancelError, setCancelError] = useState<string | null>(null)
  const [proofPresent, setProofPresent] = useState(
    Boolean(payment?.has_payment_proof)
  )
  const [proofUploadedAt, setProofUploadedAt] = useState<string | null>(
    payment?.payment_proof_uploaded_at ?? null
  )
  const [confirmationAt, setConfirmationAt] = useState<string | null>(
    payment?.payment_confirmation_at ?? null
  )
  const [proofBusy, setProofBusy] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [proofError, setProofError] = useState<string | null>(null)
  const [proofSuccess, setProofSuccess] = useState<string | null>(null)
  const [localPreview, setLocalPreview] = useState<string | null>(null)
  const proofInputRef = useRef<HTMLInputElement>(null)

  const expiresAt = payment?.expires_at ?? ""
  const isPending = payment?.status === "PENDING"
  const proofUrl = localPreview
    ? localPreview
    : proofPresent
      ? `/api/payment-proof/${order.id}?t=${encodeURIComponent(
          proofUploadedAt || payment?.updated_at || ""
        )}`
      : null

  useEffect(() => {
    if (!payment || !isPending) {
      return
    }

    const tick = () => setRemainingMs(getRemaining(expiresAt))
    tick()
    const intervalId = window.setInterval(tick, 1000)
    return () => window.clearInterval(intervalId)
  }, [payment, isPending, expiresAt])

  useEffect(() => {
    if (payment && isPending && remainingMs === 0 && !refreshed.current) {
      refreshed.current = true
      router.refresh()
    }
  }, [payment, isPending, remainingMs, router])

  if (!payment) {
    return null
  }

  const meta = STATUS_META[payment.status] ?? STATUS_META.PENDING
  const amount = Number(payment.amount_snapshot)
  const currencyCode = payment.currency_code.toLowerCase()
  const timeline = [
    {
      label: "Order created",
      at: order.created_at ?? payment.created_at,
    },
    {
      label: "Payment pending",
      at: payment.created_at,
    },
  ]

  if (payment.confirmed_at) {
    timeline.push({ label: "Payment confirmed", at: payment.confirmed_at })
  }
  if (payment.completed_at) {
    timeline.push({ label: "Order completed", at: payment.completed_at })
  }
  if (payment.canceled_at) {
    timeline.push({ label: "Order canceled", at: payment.canceled_at })
  }
  if (payment.rejected_at) {
    timeline.push({ label: "Payment rejected", at: payment.rejected_at })
  }
  if (payment.expired_at) {
    timeline.push({ label: "Payment expired", at: payment.expired_at })
  }

  const applyProofPayment = (
    updated?: {
      has_payment_proof?: boolean
      payment_proof_uploaded_at?: string | null
      payment_confirmation_at?: string | null
    } | null
  ) => {
    if (!updated) {
      return
    }
    setProofPresent(Boolean(updated.has_payment_proof))
    setProofUploadedAt(updated.payment_proof_uploaded_at ?? null)
    setConfirmationAt(updated.payment_confirmation_at ?? null)
  }

  const handleProofFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const input = event.target
    const file = input.files?.[0]
    input.value = ""

    if (!file) {
      return
    }

    const allowed = ["image/jpeg", "image/png", "image/webp"]
    if (!allowed.includes(file.type) || !/\.(jpe?g|png|webp)$/i.test(file.name)) {
      setProofError("Format bukti transfer harus JPG, JPEG, PNG, atau WEBP.")
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setProofError("Ukuran bukti transfer maksimal 5 MB.")
      return
    }

    setProofError(null)
    setProofSuccess(null)
    const preview = URL.createObjectURL(file)
    setLocalPreview(preview)
    setProofBusy(true)

    try {
      const formData = new FormData()
      formData.append("file", file)
      const response = await fetch(`/api/payment-proof/${order.id}`, {
        method: "POST",
        body: formData,
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        throw new Error(data.message || "Upload bukti transfer gagal.")
      }
      applyProofPayment(data.payment)
      setProofSuccess("Bukti transfer berhasil diunggah.")
      router.refresh()
    } catch (error) {
      setLocalPreview(null)
      setProofError(
        error instanceof Error
          ? error.message
          : "Upload bukti transfer gagal."
      )
    } finally {
      URL.revokeObjectURL(preview)
      setLocalPreview(null)
      setProofBusy(false)
    }
  }

  const handleDeleteProof = async () => {
    setProofError(null)
    setProofSuccess(null)
    setProofBusy(true)
    try {
      const response = await fetch(`/api/payment-proof/${order.id}`, {
        method: "DELETE",
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        throw new Error(data.message || "Gagal menghapus bukti transfer.")
      }
      applyProofPayment(data.payment)
      setProofSuccess("Bukti transfer dihapus.")
      router.refresh()
    } catch (error) {
      setProofError(
        error instanceof Error
          ? error.message
          : "Gagal menghapus bukti transfer."
      )
    } finally {
      setProofBusy(false)
    }
  }

  const handleConfirmPayment = async () => {
    if (!proofPresent) {
      setProofError("Upload bukti transfer terlebih dahulu.")
      return
    }
    setProofError(null)
    setProofSuccess(null)
    setConfirming(true)
    try {
      const result = await confirmQrisPayment(order.id)
      if (!result.success) {
        throw new Error(result.error || "Gagal mengonfirmasi pembayaran.")
      }
      applyProofPayment(result.payment)
      setProofSuccess("Konfirmasi pembayaran berhasil dikirim ke admin.")
      router.refresh()
    } catch (error) {
      setProofError(
        error instanceof Error
          ? error.message
          : "Gagal mengonfirmasi pembayaran."
      )
    } finally {
      setConfirming(false)
    }
  }

  const handleCancel = async () => {
    if (
      !window.confirm(
        "Cancel this order and its QRIS payment? This cannot be undone."
      )
    ) {
      return
    }

    setCancelling(true)
    setCancelError(null)

    const result = await cancelQrisOrder(order.id)

    if (!result.success) {
      setCancelError(result.error || "Could not cancel the order.")
      setCancelling(false)
      return
    }

    router.refresh()
  }

  return (
    <section
      className="border border-sware-border bg-sware-raised"
      data-testid="qris-payment-section"
    >
      <div className="flex flex-col gap-2 border-b border-sware-border p-5 xsmall:flex-row xsmall:items-end xsmall:justify-between">
        <div>
          <span className="eyebrow">Manual payment</span>
          <Heading level="h2" className="mt-1 text-3xl-regular">
            QRIS Payment
          </Heading>
        </div>
        <Text className="font-mono text-[10px] uppercase tracking-[0.18em] text-sware-muted">
          Payment #{payment.id.slice(-8).toUpperCase()}
        </Text>
      </div>

      <div className="grid grid-cols-1 gap-px border-b border-sware-border bg-sware-border xsmall:grid-cols-2">
        <div className="bg-sware-raised p-5">
          <Text className="mb-1 font-mono text-[10px] uppercase tracking-[0.18em] text-sware-muted">
            Payment amount
          </Text>
          <Text
            className="text-2xl font-semibold tracking-tight text-sware-fg"
            data-testid="qris-amount"
          >
            {convertToLocale({
              amount,
              currency_code: payment.currency_code,
            })}
          </Text>
        </div>
        <div className="bg-sware-raised p-5">
          <Text className="mb-1 font-mono text-[10px] uppercase tracking-[0.18em] text-sware-muted">
            Currency
          </Text>
          <Text className="text-sm font-medium uppercase text-sware-fg">
            {currencyCode.toUpperCase()}
          </Text>
        </div>
        <div className="bg-sware-raised p-5">
          <Text className="mb-1 font-mono text-[10px] uppercase tracking-[0.18em] text-sware-muted">
            Order number
          </Text>
          <Text className="text-sm font-medium text-sware-fg">
            #{order.display_id}
          </Text>
        </div>
        <div className="bg-sware-raised p-5">
          <Text className="mb-1 font-mono text-[10px] uppercase tracking-[0.18em] text-sware-muted">
            Payment deadline
          </Text>
          <Text className="text-sm font-medium text-sware-fg">
            {formatWibDateTime(payment.expires_at)}
          </Text>
          {isPending && (
            <Text
              className={clx(
                "mt-1 font-mono text-xs",
                remainingMs !== null && remainingMs <= 0
                  ? "text-red-600 dark:text-red-400"
                  : "text-sware-brand"
              )}
              data-testid="qris-countdown"
            >
              Time remaining: {formatRemaining(remainingMs)}
            </Text>
          )}
        </div>
      </div>

      <div className="p-5">
        <div className="flex flex-col gap-2 border-b border-sware-border pb-5">
          <Heading level="h3" className="text-base font-semibold">
            {meta.message}
          </Heading>
          {payment.status === "REJECTED" && payment.rejection_note && (
            <div
              className="mt-2 border border-red-500/40 bg-red-500/10 p-4"
              role="alert"
              data-testid="qris-rejection-note"
            >
              <Text className="mb-1 font-mono text-[10px] uppercase tracking-[0.18em] text-red-700 dark:text-red-300">
                Rejection reason
              </Text>
              <Text className="whitespace-pre-wrap text-sm text-sware-fg">
                {payment.rejection_note}
              </Text>
            </div>
          )}
          {payment.admin_note && (
            <div
              className="mt-2 border border-sware-brand bg-sware-surface p-4"
              role="note"
              data-testid="qris-admin-note"
            >
              <Text className="mb-1 font-mono text-[10px] uppercase tracking-[0.18em] text-sware-brand">
                Catatan dari Admin
              </Text>
              <Text className="whitespace-pre-wrap text-sm text-sware-fg">
                {payment.admin_note}
              </Text>
            </div>
          )}
        </div>

        {isPending && payment.qr_svg && (
          <div className="grid grid-cols-1 gap-8 border-b border-sware-border py-6 small:grid-cols-[300px_1fr] small:items-start">
            <div className="mx-auto w-full max-w-[300px]">
              <div
                className="border border-sware-border bg-white p-4 text-black dark:bg-[#0C0C0C] dark:text-white"
                data-testid="qris-qr"
                dangerouslySetInnerHTML={{ __html: payment.qr_svg }}
              />
              <Text className="mt-3 text-center font-mono text-[10px] uppercase tracking-[0.18em] text-sware-muted">
                Scan with a QRIS-compatible app
              </Text>
            </div>
            <div className="flex flex-col gap-4">
              <div>
                <span className="eyebrow">How to pay</span>
                <ol className="mt-3 flex flex-col gap-3 text-sm text-sware-fg">
                  <li className="flex gap-3">
                    <span className="font-mono text-xs text-sware-brand">01</span>
                    <span>
                      Open any QRIS-compatible banking or e-wallet application.
                    </span>
                  </li>
                  <li className="flex gap-3">
                    <span className="font-mono text-xs text-sware-brand">02</span>
                    <span>Scan the QR code shown on this page.</span>
                  </li>
                  <li className="flex gap-3">
                    <span className="font-mono text-xs text-sware-brand">03</span>
                    <span>
                      Check the merchant name and pay exactly{" "}
                      {convertToLocale({
                        amount,
                        currency_code: payment.currency_code,
                      })}
                      .
                    </span>
                  </li>
                  <li className="flex gap-3">
                    <span className="font-mono text-xs text-sware-brand">04</span>
                    <span>
                      Keep your payment proof. An administrator will confirm
                      your payment after verification.
                    </span>
                  </li>
                </ol>
              </div>

              {payment.customer_note && (
                <div className="border-l-2 border-sware-brand bg-sware-surface p-4">
                  <Text className="mb-1 font-mono text-[10px] uppercase tracking-[0.18em] text-sware-muted">
                    Your note
                  </Text>
                  <Text
                    className="whitespace-pre-wrap text-sm text-sware-fg"
                    data-testid="qris-customer-note"
                  >
                    {payment.customer_note}
                  </Text>
                </div>
              )}

              <div className="flex flex-col gap-2">
                <Button
                  variant="secondary"
                  size="small"
                  onClick={handleCancel}
                  isLoading={cancelling}
                  data-testid="qris-cancel-button"
                >
                  Cancel order
                </Button>
                {cancelError && (
                  <Text className="text-xs text-red-600 dark:text-red-400">
                    {cancelError}
                  </Text>
                )}
              </div>
            </div>
          </div>
        )}

        {isPending && (
          <div
            className="border-b border-sware-border p-5"
            data-testid="payment-proof-section"
          >
            <div className="mb-4 flex flex-col gap-1">
              <span className="eyebrow">Payment Proof</span>
              <Heading level="h3" className="text-base font-semibold">
                Upload Payment Proof
              </Heading>
              <Text className="text-xs text-sware-muted">
                Upload gambar bukti transfer (JPG, PNG, atau WEBP, maksimal 5
                MB).
              </Text>
            </div>

            {proofUrl && (
              <div
                className="border border-sware-border bg-white p-3 dark:bg-[#0C0C0C]"
                data-testid="payment-proof-preview-container"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={proofUrl}
                  alt="Payment proof preview"
                  className="mx-auto max-h-[320px] w-auto max-w-full object-contain"
                  data-testid="payment-proof-preview"
                />
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <input
                ref={proofInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={handleProofFileChange}
                data-testid="payment-proof-input"
              />
              {!confirmationAt && (
                <>
                  <Button
                    variant="secondary"
                    size="small"
                    onClick={() => proofInputRef.current?.click()}
                    isLoading={proofBusy}
                    data-testid="upload-payment-proof-button"
                  >
                    {proofPresent
                      ? "Replace Payment Proof"
                      : "Upload Payment Proof"}
                  </Button>
                  {proofPresent && (
                    <Button
                      variant="secondary"
                      size="small"
                      onClick={handleDeleteProof}
                      disabled={proofBusy}
                      data-testid="delete-payment-proof-button"
                    >
                      Remove
                    </Button>
                  )}
                </>
              )}
              {proofPresent && !confirmationAt && (
                <Button
                  variant="primary"
                  size="small"
                  onClick={handleConfirmPayment}
                  isLoading={confirming}
                  disabled={proofBusy}
                  data-testid="confirm-payment-button"
                >
                  Already Paid
                </Button>
              )}
              {confirmationAt && (
                <Text
                  className="font-mono text-[11px] uppercase tracking-[0.12em] text-sware-brand"
                  data-testid="payment-confirmation-time"
                >
                  Confirmation sent: {formatWibDateTime(confirmationAt)}
                </Text>
              )}
            </div>

            {!proofPresent && !confirmationAt && (
              <Text className="mt-3 text-xs text-sware-muted">
                Upload bukti transfer terlebih dahulu sebelum konfirmasi
                pembayaran.
              </Text>
            )}
            {proofError && (
              <Text
                className="mt-3 text-xs text-red-600 dark:text-red-400"
                role="alert"
                data-testid="payment-proof-error"
              >
                {proofError}
              </Text>
            )}
            {proofSuccess && (
              <Text
                className="mt-3 text-xs text-emerald-600 dark:text-emerald-400"
                role="status"
                data-testid="payment-proof-success"
              >
                {proofSuccess}
              </Text>
            )}
          </div>
        )}

        {!isPending && payment.customer_note && (
          <div className="border-b border-sware-border py-5">
            <Text className="mb-1 font-mono text-[10px] uppercase tracking-[0.18em] text-sware-muted">
              Your note
            </Text>
            <Text
              className="whitespace-pre-wrap text-sm text-sware-fg"
              data-testid="qris-customer-note"
            >
              {payment.customer_note}
            </Text>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 pt-5 small:grid-cols-2">
          <div>
            <span className="eyebrow">Payment timeline</span>
            <ol className="mt-4 flex flex-col gap-3 border-l border-sware-border pl-4">
              {timeline.map((entry) => (
                <li key={entry.label} className="relative">
                  <span className="absolute -left-[21px] top-1 h-2 w-2 bg-sware-brand" />
                  <Text className="text-sm font-medium text-sware-fg">
                    {entry.label}
                  </Text>
                  <Text className="text-xs text-sware-muted">
                    {formatWibDateTime(entry.at)}
                  </Text>
                </li>
              ))}
            </ol>
          </div>
          <div className="flex flex-col justify-end">
            <div className="flex items-center justify-between border-t border-sware-border pt-4">
              <span className="eyebrow">Payment status</span>
              <Badge
                color={meta.badge}
                aria-label={`Payment status: ${meta.label}`}
                data-testid="qris-status"
              >
                {meta.label}
              </Badge>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default QrisPayment
