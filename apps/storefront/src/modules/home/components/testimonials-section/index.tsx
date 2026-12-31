import SectionHeading from "@modules/common/components/section-heading"
import TestimonialCard from "@modules/home/components/cards/testimonial-card"
import Marquee from "@modules/home/components/marquee"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import {
  DEMO_TESTIMONIALS,
  getDemoTestimonialSummary,
} from "@modules/home/data/testimonials"
import {
  formatFeedbackDate,
  type StoreTestimonialPreview,
} from "@lib/util/feedback"

const PreviewStars = ({ rating }: { rating: number }) => (
  <span
    className="inline-flex items-center gap-0.5"
    aria-label={`Rating ${rating} dari 5`}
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

const TestimonialsSection = ({
  previews = [],
}: {
  previews?: StoreTestimonialPreview[]
}) => {
  const hasReal = previews.length > 0
  const summary = getDemoTestimonialSummary()
  const average = hasReal
    ? previews.reduce((sum, item) => sum + item.rating, 0) / previews.length
    : summary.average

  return (
    <section
      id="testimoni"
      className="border-b border-sware-border py-10 small:py-14"
      aria-labelledby="testimonials-heading"
    >
      <div className="content-container">
        <SectionHeading
          eyebrow="07 / Testimoni"
          title={hasReal ? "Kata customer" : "Preview testimoni"}
          emphasis={hasReal ? "kami." : "simulasi."}
          description={
            hasReal
              ? "Testimoni asli dari customer SWare. Balasan admin tidak ditampilkan pada preview ini."
              : "Contoh ulasan (demo) untuk pratinjau desain. Belum diverifikasi sebagai ulasan pelanggan nyata."
          }
        />

        {hasReal ? (
          <>
            <div className="mb-8 flex flex-col gap-4 border border-sware-border bg-sware-raised p-5 xsmall:flex-row xsmall:items-center xsmall:justify-between">
              <div className="flex flex-col gap-2">
                <span
                  className="inline-flex w-fit items-center border border-sware-brand px-2 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-sware-brand"
                  data-testid="testimonial-real-label"
                >
                  Testimoni Customer
                </span>
                <p className="text-small-regular text-sware-muted">
                  Preview testimoni terbaru. Lihat semua testimoni dan balasan
                  admin di halaman Testimoni.
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-4">
                <div className="flex shrink-0 items-baseline gap-2">
                  <span
                    className="text-4xl font-semibold tracking-tight text-sware-fg"
                    data-testid="testimonial-average"
                  >
                    {average.toFixed(1).replace(".", ",")}/5
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-sware-muted">
                    {previews.length} ulasan
                  </span>
                </div>
                <LocalizedClientLink
                  href="/testimoni"
                  className="inline-flex h-10 items-center justify-center border border-sware-border px-4 font-mono text-[10px] uppercase tracking-[0.16em] text-sware-fg transition-colors hover:border-sware-brand hover:text-sware-brand"
                  data-testid="home-view-all-testimonials"
                >
                  Lihat Semua
                </LocalizedClientLink>
              </div>
            </div>

            <div
              className="grid grid-cols-1 gap-4 small:grid-cols-2 large:grid-cols-3"
              data-testid="home-testimonial-previews"
            >
              {previews.slice(0, 6).map((item) => (
                <article
                  key={item.id}
                  className="flex flex-col justify-between gap-3 border border-sware-border bg-sware-raised p-5"
                  data-testid="home-testimonial-card"
                >
                  <div className="flex flex-col gap-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold tracking-tight text-sware-fg">
                        {item.customer_name}
                      </p>
                      <PreviewStars rating={item.rating} />
                    </div>
                    <p className="break-words text-small-regular leading-relaxed text-sware-fg">
                      &ldquo;{item.message}&rdquo;
                    </p>
                  </div>
                  <p className="border-t border-sware-border pt-3 font-mono text-[9px] uppercase tracking-[0.14em] text-sware-subtle">
                    {formatFeedbackDate(item.created_at)}
                  </p>
                </article>
              ))}
            </div>
          </>
        ) : (
          <>
            <div className="mb-8 flex flex-col gap-4 border border-sware-border bg-sware-raised p-5 xsmall:flex-row xsmall:items-center xsmall:justify-between">
              <div className="flex flex-col gap-2">
                <span
                  className="inline-flex w-fit items-center border border-sware-brand px-2 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-sware-brand"
                  data-testid="testimonial-demo-label"
                >
                  Preview Testimoni &mdash; Data Simulasi
                </span>
                <p className="text-small-regular text-sware-muted">
                  Nama, teks, rating, dan tanggal di bawah ini adalah data simulasi
                  untuk keperluan tampilan, bukan bukti sosial terverifikasi.
                </p>
              </div>
              <div className="flex shrink-0 items-baseline gap-3">
                <span
                  className="text-4xl font-semibold tracking-tight text-sware-fg"
                  data-testid="testimonial-average"
                >
                  {summary.averageLabel}/5
                </span>
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-sware-muted">
                  dari {summary.count} ulasan simulasi
                </span>
              </div>
            </div>
          </>
        )}
      </div>

      {!hasReal && (
        <div className="border-t border-sware-border bg-sware-surface py-6">
          <Marquee ariaLabel="Preview testimoni simulasi" duration="60s">
            {DEMO_TESTIMONIALS.map((item, index) => (
              <TestimonialCard key={`${item.name}-${index}`} item={item} />
            ))}
          </Marquee>
        </div>
      )}
    </section>
  )
}

export default TestimonialsSection
