import { DemoTestimonial } from "../../data/testimonials"

const TestimonialAvatar = () => {
  return (
    <span
      className="flex h-10 w-10 shrink-0 items-center justify-center border border-sware-border bg-sware-surface text-sware-muted"
      aria-hidden="true"
      data-testid="testimonial-avatar"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-5 w-5"
      >
        <circle cx="12" cy="8" r="3.25" stroke="currentColor" strokeWidth="1.5" />
        <path
          d="M5.5 19.25C5.5 15.8 8.1 13.5 12 13.5C15.9 13.5 18.5 15.8 18.5 19.25"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="square"
        />
      </svg>
    </span>
  )
}

const StarRating = ({ rating }: { rating: number }) => {
  return (
    <div
      className="flex items-center gap-1"
      aria-label={`Rating ${rating} dari 5`}
      data-testid="testimonial-rating"
    >
      <span className="flex items-center gap-0.5" aria-hidden="true">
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
            >
              <path d="M10 2.5l2.3 4.9 5.2.7-3.8 3.7.9 5.3L10 14.6l-4.6 2.5.9-5.3L2.5 8.1l5.2-.7L10 2.5z" />
            </svg>
          )
        })}
      </span>
      <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-sware-muted">
        {rating}/5
      </span>
    </div>
  )
}

const formatSimulationDate = (date: string) => {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`))
}

const TestimonialCard = ({ item }: { item: DemoTestimonial }) => {
  return (
    <article
      className="flex h-[360px] w-[300px] shrink-0 flex-col justify-between gap-4 border border-sware-border bg-sware-raised p-5 small:w-[340px]"
      data-testid="testimonial-card"
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <TestimonialAvatar />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold tracking-tight text-sware-fg">
              {item.name}
            </p>
            <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-sware-subtle">
              Ulasan simulasi
            </p>
          </div>
        </div>
        <StarRating rating={item.rating} />
        <p className="break-words text-small-regular leading-relaxed text-sware-fg">
          &ldquo;{item.text}&rdquo;
        </p>
      </div>
      <div className="border-t border-sware-border pt-3">
        <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-sware-subtle">
          Tanggal simulasi: {formatSimulationDate(item.date)}
        </p>
      </div>
    </article>
  )
}

export default TestimonialCard
