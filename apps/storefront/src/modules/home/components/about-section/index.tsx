import SectionHeading from "@modules/common/components/section-heading"

const AboutSection = () => {
  return (
    <section
      id="tentang"
      className="border-b border-sware-border py-10 small:py-14"
      aria-labelledby="about-heading"
    >
      <div className="content-container">
        <SectionHeading
          eyebrow="01 / Tentang SWare"
          title="SWare adalah"
          emphasis="platform digital."
        />
        <div className="grid grid-cols-1 gap-8 small:grid-cols-12">
          <div className="small:col-span-7">
            <h3
              id="about-heading"
              className="text-2xl small:text-3xl font-semibold tracking-tight leading-tight text-sware-fg"
            >
              Satu tempat untuk layanan server, script/source code, dan credit
              API dari Nelsen Creative.
            </h3>
          </div>
          <div className="small:col-span-5">
            <p className="text-base-regular text-sware-muted">
              SWare adalah platform e-commerce digital dari Nelsen Creative.
              Produk dan layanan digital dikelompokkan agar mudah diperiksa
              sebelum membeli, lalu dipesan melalui satu alur checkout.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}

export default AboutSection
