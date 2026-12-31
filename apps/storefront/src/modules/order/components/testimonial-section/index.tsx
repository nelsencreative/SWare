"use client"

import { useState } from "react"
import { submitTestimonial } from "@lib/data/feedback"
import {
  formatFeedbackDate,
  type StoreTestimonial,
} from "@lib/util/feedback"
import { Heading, Text } from "@modules/common/components/ui"
import NeedHelp from "@modules/common/components/need-help"

type TestimonialSectionProps = {
  orderId: string
  completed: boolean
  existingTestimonial: StoreTestimonial | null
  defaultName: string
}

const RATING_OPTIONS = [
  { value: 5, label: "5 - Sangat Puas" },
  { value: 4, label: "4 - Puas" },
  { value: 3, label: "3 - Cukup" },
  { value: 2, label: "2 - Kurang" },
  { value: 1, label: "1 - Kecewa" },
]

const Stars = ({ rating }: { rating: number }) => (
  <span
    className="inline-flex items-center gap-0.5"
    aria-label={`Rating ${rating} dari 5`}
    data-testid="testimonial-stars"
  >
    {Array.from({ length: 5 }, (_, index) => {
      const filled = index < rating
      return (
        <svg
          key={index}
          viewBox="0 0 20 20"
          className={`h-3.5 w-3.5 ${
            filled ? "text-sware-brand" : "text-sware-subtle"
          }`}
          fill={filled ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth="1.4"
          aria-hidden="true"
        >
          <path d="M10 2.5l2.3 4.9 5.2.7-3.8 3.7.9 5.3L10 14.6l-4.6 2.5.9-5.3L2.5 8.1l5.2-.7L10 2.5z" />
        </svg>
      )
    })}
  </span>
)

const TestimonialReadonlyCard = ({
  testimonial,
}: {
  testimonial: StoreTestimonial
}) => (
  <div
    className="border border-sware-border bg-sware-bg p-4"
    data-testid="order-testimonial-submitted"
  >
    <div className="flex flex-wrap items-center justify-between gap-2">
      <Text className="text-sm font-semibold text-sware-fg">
        {testimonial.customer_name}
      </Text>
      <Stars rating={testimonial.rating} />
    </div>
    <p className="mt-2 whitespace-pre-wrap text-small-regular leading-relaxed text-sware-fg">
      {testimonial.message}
    </p>
    <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.14em] text-sware-subtle">
      {formatFeedbackDate(testimonial.created_at)}
    </p>
    {testimonial.admin_reply && (
      <div className="mt-4 border border-sware-border bg-sware-raised p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-sware-brand">
            Balasan Admin
          </span>
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-sware-subtle">
            {formatFeedbackDate(testimonial.admin_reply_at)}
          </span>
        </div>
        <p className="mt-1 text-xs font-medium text-sware-fg">
          {testimonial.admin_reply_by || "Admin"}
        </p>
        <p className="mt-2 whitespace-pre-wrap text-small-regular leading-relaxed text-sware-muted">
          {testimonial.admin_reply}
        </p>
      </div>
    )}
  </div>
)

const TestimonialSection = ({
  orderId,
  completed,
  existingTestimonial,
  defaultName,
}: TestimonialSectionProps) => {
  const [testimonial, setTestimonial] = useState<StoreTestimonial | null>(
    existingTestimonial
  )
  const [name, setName] = useState(defaultName)
  const [rating, setRating] = useState(5)
  const [ratingOpen, setRatingOpen] = useState(false)
  const [message, setMessage] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (!completed) {
    return null
  }

  const handleSubmit = async () => {
    if (submitting) return
    setError(null)
    if (name.trim().length < 2) {
      setError("Nama minimal 2 karakter.")
      return
    }
    if (message.trim().length < 3) {
      setError("Pesan testimoni minimal 3 karakter.")
      return
    }
    setSubmitting(true)
    const result = await submitTestimonial({
      orderId,
      name: name.trim(),
      rating,
      message: message.trim(),
    })
    setSubmitting(false)
    if (!result.success || !result.testimonial) {
      setError(result.error ?? "Gagal mengirim testimoni.")
      return
    }
    setTestimonial(result.testimonial)
  }

  return (
    <section
      className="border border-sware-border bg-sware-raised"
      data-testid="order-testimonial-section"
    >
      <div className="border-b border-sware-border p-5">
        <span className="eyebrow">Order completed</span>
        <Heading level="h2" className="mt-1 text-3xl-regular">
          Testimoni
        </Heading>
        <p className="mt-1 text-small-regular text-sware-muted">
          Bagikan pengalaman Anda. Testimoni tidak dapat diedit atau dihapus
          setelah dikirim.
        </p>
      </div>

      <div className="flex flex-col gap-4 p-5">
        {testimonial ? (
          <TestimonialReadonlyCard testimonial={testimonial} />
        ) : (
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <label
                htmlFor="testimonial-name"
                className="font-mono text-[10px] uppercase tracking-[0.16em] text-sware-muted"
              >
                Nama
              </label>
              <input
                id="testimonial-name"
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={80}
                placeholder="Nama yang ditampilkan"
                className="h-10 border border-sware-border bg-sware-bg px-3 text-sm text-sware-fg outline-none placeholder:text-sware-subtle focus:border-sware-brand"
                data-testid="testimonial-name-input"
              />
            </div>

            <div className="flex flex-col gap-1">
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-sware-muted">
                Rating
              </span>
              <div className="relative w-full small:w-[240px]">
                <button
                  type="button"
                  onClick={() => setRatingOpen((current) => !current)}
                  aria-haspopup="listbox"
                  aria-expanded={ratingOpen}
                  className="flex h-10 w-full items-center justify-between gap-2 border border-sware-border bg-sware-bg px-3 text-sm text-sware-fg hover:border-sware-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sware-brand"
                  data-testid="testimonial-rating-button"
                >
                  <span className="flex items-center gap-2">
                    <Stars rating={rating} />
                    <span className="text-xs text-sware-muted">
                      {rating}/5
                    </span>
                  </span>
                  <span className="font-mono text-[10px] text-sware-muted">
                    {ratingOpen ? "▲" : "▼"}
                  </span>
                </button>
                {ratingOpen && (
                  <ul
                    role="listbox"
                    aria-label="Pilih rating"
                    className="absolute left-0 right-0 top-full z-20 mt-1 border border-sware-border bg-sware-bg shadow-lg"
                    data-testid="testimonial-rating-menu"
                  >
                    {RATING_OPTIONS.map((option) => (
                      <li key={option.value} role="option" aria-selected={rating === option.value}>
                        <button
                          type="button"
                          onClick={() => {
                            setRating(option.value)
                            setRatingOpen(false)
                          }}
                          className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm transition-colors hover:bg-sware-raised ${
                            rating === option.value
                              ? "text-sware-brand"
                              : "text-sware-fg"
                          }`}
                          data-testid={`testimonial-rating-option-${option.value}`}
                        >
                          <span>{option.label}</span>
                          <Stars rating={option.value} />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="testimonial-message"
                className="font-mono text-[10px] uppercase tracking-[0.16em] text-sware-muted"
              >
                Pesan testimoni
              </label>
              <textarea
                id="testimonial-message"
                rows={4}
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                maxLength={1000}
                placeholder="Tulis pengalaman Anda menggunakan layanan SWare..."
                className="w-full resize-y border border-sware-border bg-sware-bg px-3 py-2 text-sm text-sware-fg outline-none placeholder:text-sware-subtle focus:border-sware-brand"
                data-testid="testimonial-message-input"
              />
            </div>

            {error && (
              <p
                className="text-xs text-red-600 dark:text-red-400"
                role="alert"
                data-testid="testimonial-error"
              >
                {error}
              </p>
            )}

            <div>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={submitting}
                className="inline-flex h-10 items-center justify-center border border-sware-brand bg-sware-brand px-5 font-mono text-[10px] uppercase tracking-[0.16em] text-white transition-colors hover:border-sware-fg hover:bg-sware-fg disabled:cursor-not-allowed disabled:opacity-50"
                data-testid="testimonial-submit-button"
              >
                {submitting ? "Mengirim..." : "Kirim Testimoni"}
              </button>
            </div>
          </div>
        )}

        <NeedHelp source="order" orderId={orderId} />
      </div>
    </section>
  )
}

export default TestimonialSection
