"use client"

import { MAX_CUSTOMER_NOTE_LENGTH } from "@lib/util/qris"
import { Text, clx } from "@modules/common/components/ui"

type CustomerNoteFieldProps = {
  value: string
  onChange: (value: string) => void
  onBlur?: () => void
  error?: string | null
  disabled?: boolean
}

const CustomerNoteField = ({
  value,
  onChange,
  onBlur,
  error,
  disabled,
}: CustomerNoteFieldProps) => {
  const remaining = Math.max(0, MAX_CUSTOMER_NOTE_LENGTH - value.length)

  return (
    <div className="mt-6 flex flex-col gap-2 border-t border-sware-border pt-6">
      <label
        htmlFor="customer-note"
        className="text-xs font-medium uppercase tracking-[0.08em] text-sware-fg"
      >
        Order note (optional)
      </label>
      <textarea
        id="customer-note"
        name="customer_note"
        rows={3}
        maxLength={MAX_CUSTOMER_NOTE_LENGTH}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
        placeholder="Tambahkan catatan untuk order ini (instruksi khusus, referensi pembayaran, dll.)"
        aria-describedby="customer-note-count"
        data-testid="customer-note-input"
        className="w-full resize-y rounded-none border border-sware-border bg-sware-raised p-3 text-sm text-sware-fg placeholder:text-sware-subtle focus:border-sware-brand focus:outline-none focus:ring-1 focus:ring-sware-brand disabled:cursor-not-allowed disabled:opacity-50"
      />
      <div className="flex flex-col gap-1 xsmall:flex-row xsmall:items-center xsmall:justify-between">
        <Text className="text-xs text-sware-muted">
          Optional. Visible to the administrator handling your payment.
        </Text>
        <span
          id="customer-note-count"
          className={clx(
            "font-mono text-[10px] uppercase tracking-[0.12em]",
            remaining <= 100 ? "text-sware-brand" : "text-sware-subtle"
          )}
        >
          {remaining} characters remaining
        </span>
      </div>
      {error && (
        <Text className="text-xs text-red-600 dark:text-red-400" role="alert">
          {error}
        </Text>
      )}
    </div>
  )
}

export default CustomerNoteField
