import { formatFeedbackDate, type StoreTestimonial } from "@lib/util/feedback"

const Stars = ({ rating }: { rating: number }) => (
  <div
    className="flex items-center gap-0.5"
    aria-label={`Rating ${rating} dari 5`}
    data-testid="testimonial-rating"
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
    <span className="ml-1 font-mono text-[10px] uppercase tracking-[0.12em] text-sware-muted">
      {rating}/5
    </span>
  </div>
)

const TestimonialListCard = ({
  testimonial,
}: {
  testimonial: StoreTestimonial
}) => {
  return (
    <article
      className="border border-sware-border bg-sware-raised p-5 small:p-6"
      data-testid="testimonial-card"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3
            className="text-base font-semibold tracking-tight text-sware-fg"
            data-testid="testimonial-name"
          >
            {testimonial.customer_name}
          </h3>
          <div className="mt-1">
            <Stars rating={testimonial.rating} />
          </div>
        </div>
        <time
          className="font-mono text-[10px] uppercase tracking-[0.14em] text-sware-subtle"
          dateTime={testimonial.created_at}
          data-testid="testimonial-date"
        >
          {formatFeedbackDate(testimonial.created_at)}
        </time>
      </div>

      <p
        className="mt-4 whitespace-pre-wrap break-words text-small-regular leading-relaxed text-sware-fg"
        data-testid="testimonial-message"
      >
        {testimonial.message}
      </p>

      {testimonial.admin_reply && (
        <div
          className="mt-4 border border-sware-border bg-sware-bg p-4"
          data-testid="testimonial-admin-reply"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-sware-brand">
              Balasan Admin
            </span>
            <time
              className="font-mono text-[10px] uppercase tracking-[0.14em] text-sware-subtle"
              dateTime={testimonial.admin_reply_at ?? undefined}
              data-testid="testimonial-reply-date"
            >
              {formatFeedbackDate(testimonial.admin_reply_at)}
            </time>
          </div>
          <p
            className="mt-2 text-sm font-semibold text-sware-fg"
            data-testid="testimonial-reply-name"
          >
            {testimonial.admin_reply_by || "Admin"}
          </p>
          <p
            className="mt-2 whitespace-pre-wrap break-words text-small-regular leading-relaxed text-sware-muted"
            data-testid="testimonial-reply-message"
          >
            {testimonial.admin_reply}
          </p>
        </div>
      )}
    </article>
  )
}

export default TestimonialListCard
