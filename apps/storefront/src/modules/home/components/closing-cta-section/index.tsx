import LocalizedClientLink from "@modules/common/components/localized-client-link"
import NeedHelp from "@modules/common/components/need-help"

const ClosingCtaSection = () => {
  return (
    <section id="kontak" className="border-b border-sware-border py-12 small:py-20">
      <div className="content-container">
        <div className="grid grid-cols-1 gap-8 border border-sware-border bg-sware-raised p-6 small:grid-cols-12 small:p-10">
          <div className="flex flex-col gap-4 small:col-span-8">
            <span className="eyebrow">08 / Mulai</span>
            <h2 className="text-3xl small:text-4xl font-semibold tracking-tight leading-[1.05] text-sware-fg">
              Temukan layanan yang sesuai,
              <br />
              <span className="font-serif italic font-normal text-sware-brand">
                dalam satu tempat.
              </span>
            </h2>
            <p className="max-w-xl text-base-regular text-sware-muted">
              Jelajahi katalog produk digital SWare atau hubungi support jika
              Anda membutuhkan informasi tambahan sebelum membeli.
            </p>
          </div>
          <div className="flex flex-col justify-end gap-3 small:col-span-4">
            <LocalizedClientLink
              href="/store"
              className="inline-flex h-12 items-center justify-center rounded-none bg-sware-brand px-6 text-sm font-medium uppercase tracking-[0.08em] text-white transition-colors hover:bg-sware-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sware-brand focus-visible:ring-offset-2 focus-visible:ring-offset-sware-bg"
            >
              Jelajahi Produk
            </LocalizedClientLink>
            <LocalizedClientLink
              href="/contact"
              className="inline-flex h-12 items-center justify-center border border-sware-border px-6 font-mono text-[11px] uppercase tracking-[0.16em] text-sware-fg transition-colors hover:border-sware-brand hover:text-sware-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sware-brand focus-visible:ring-offset-2 focus-visible:ring-offset-sware-bg"
            >
              Hubungi Support
            </LocalizedClientLink>
          </div>
        </div>
        <NeedHelp source="home" className="mt-6" />
      </div>
    </section>
  )
}

export default ClosingCtaSection
