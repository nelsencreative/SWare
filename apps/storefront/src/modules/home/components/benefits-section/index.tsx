import SectionHeading from "@modules/common/components/section-heading"

const BENEFITS = [
  "Produk dan layanan digital terorganisir dalam tiga kelompok.",
  "Pilihan paket dan spesifikasi dijelaskan sebelum membeli.",
  "Detail layanan dapat diperiksa pada halaman produk.",
  "Pemesanan dilakukan melalui satu platform SWare.",
  "Layanan dikelola oleh Nelsen Creative.",
]

const BenefitsSection = () => {
  return (
    <section
      id="manfaat"
      className="border-b border-sware-border py-10 small:py-14"
      aria-labelledby="benefits-heading"
    >
      <div className="content-container">
        <SectionHeading
          eyebrow="05 / Manfaat"
          title="Pengalaman belanja"
          emphasis="yang jelas."
        />
        <div className="grid grid-cols-1 gap-8 small:grid-cols-12">
          <div className="small:col-span-5">
            <p className="text-2xl small:text-3xl font-semibold tracking-tight leading-tight text-sware-fg">
              Semua informasi utama tersedia sebelum Anda memutuskan.
            </p>
          </div>
          <ul className="small:col-span-7 border-t border-sware-border">
            {BENEFITS.map((benefit, index) => (
              <li
                key={benefit}
                className="flex items-start gap-4 border-b border-sware-border py-4"
              >
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center border border-sware-border font-mono text-[10px] text-sware-brand">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="text-base-regular text-sware-fg">{benefit}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

export default BenefitsSection
