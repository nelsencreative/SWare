import LocalizedClientLink from "@modules/common/components/localized-client-link"
import TestimonialListCard from "@modules/testimonials/components/testimonial-list-card"
import type { StoreTestimonial } from "@lib/util/feedback"

const TestimonialsTemplate = ({
  testimonials,
}: {
  testimonials: StoreTestimonial[]
}) => {
  const count = testimonials.length
  const average = count
    ? testimonials.reduce((sum, item) => sum + item.rating, 0) / count
    : 0

  return (
    <div className="content-container py-8 small:py-10" data-testid="testimoni-page">
      <header className="flex flex-col gap-4 border-b border-sware-border pb-6 mb-8 xsmall:flex-row xsmall:items-end xsmall:justify-between">
        <div>
          <span className="eyebrow">Customer Reviews</span>
          <h1 className="mt-2 text-4xl small:text-5xl font-semibold uppercase tracking-[-0.04em] text-sware-fg">
            Testimoni
          </h1>
          <p className="mt-3 max-w-2xl text-small-regular leading-relaxed text-sware-muted">
            Pengalaman nyata dari customer SWare setelah pesanan selesai.
            Semua testimoni dapat dilihat oleh siapa saja.
          </p>
        </div>
        {count > 0 && (
          <div className="flex shrink-0 items-baseline gap-2">
            <span className="text-3xl font-semibold tracking-tight text-sware-fg">
              {average.toFixed(1).replace(".", ",")}/5
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-sware-muted">
              {count} testimoni
            </span>
          </div>
        )}
      </header>

      {count === 0 ? (
        <div
          className="border border-sware-border px-6 py-16 text-center"
          data-testid="testimoni-empty"
        >
          <span className="eyebrow">Belum ada testimoni</span>
          <p className="mt-3 text-small-regular text-sware-muted">
            Testimoni akan muncul di sini setelah customer menyelesaikan
            pesanannya dan mengirim testimoni.
          </p>
          <div className="mt-6">
            <LocalizedClientLink
              href="/store"
              className="font-mono text-[11px] uppercase tracking-[0.16em] text-sware-fg hover:text-sware-brand"
            >
              Lihat Produk
            </LocalizedClientLink>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-4" data-testid="testimoni-list">
          {testimonials.map((testimonial) => (
            <TestimonialListCard
              key={testimonial.id}
              testimonial={testimonial}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export default TestimonialsTemplate
