"use client"

import { useState } from "react"
import { submitHelpReport } from "@lib/data/feedback"
import { clx } from "@modules/common/components/ui"

type NeedHelpProps = {
  source: string
  orderId?: string | null
  className?: string
}

const NeedHelp = ({ source, orderId, className }: NeedHelpProps) => {
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const handleSubmit = async () => {
    if (!message.trim() || submitting) return
    setSubmitting(true)
    setError(null)
    setSuccess(false)
    const result = await submitHelpReport({
      message,
      orderId: orderId ?? null,
      source,
    })
    setSubmitting(false)
    if (!result.success) {
      setError(result.error ?? "Gagal mengirim laporan.")
      return
    }
    setMessage("")
    setSuccess(true)
    if (orderId) {
      window.location.reload()
    }
  }

  return (
    <div
      className={clx("border border-sware-border bg-sware-raised", className)}
      data-testid={`need-help-${source}`}
    >
      <button
        type="button"
        onClick={() => {
          setOpen((current) => !current)
          setSuccess(false)
        }}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left"
        data-testid="need-help-toggle"
      >
        <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-sware-fg">
          Need Help?
        </span>
        <span className="font-mono text-[11px] text-sware-muted">
          {open ? "Tutup" : "Tulis laporan"}
        </span>
      </button>

      {open && (
        <div className="border-t border-sware-border p-4">
          <textarea
            rows={4}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            maxLength={1000}
            placeholder="Tulis kendala, pertanyaan, atau laporan Anda di sini..."
            className="w-full resize-y border border-sware-border bg-sware-bg px-3 py-2 text-sm text-sware-fg outline-none placeholder:text-sware-subtle focus:border-sware-brand"
            data-testid="need-help-textarea"
          />
          {error && (
            <p
              className="mt-2 text-xs text-red-600 dark:text-red-400"
              role="alert"
              data-testid="need-help-error"
            >
              {error}
            </p>
          )}
          {success && (
            <p
              className="mt-2 text-xs text-sware-brand"
              data-testid="need-help-success"
            >
              Laporan terkirim. Admin akan segera meninjaunya.
            </p>
          )}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-sware-subtle">
              {message.length}/1000
            </span>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting || message.trim().length < 3}
              className="inline-flex h-9 items-center justify-center border border-sware-brand bg-sware-brand px-4 font-mono text-[10px] uppercase tracking-[0.16em] text-white transition-colors hover:bg-sware-fg hover:border-sware-fg disabled:cursor-not-allowed disabled:opacity-50"
              data-testid="need-help-submit"
            >
              {submitting ? "Mengirim..." : "Kirim Laporan"}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default NeedHelp
