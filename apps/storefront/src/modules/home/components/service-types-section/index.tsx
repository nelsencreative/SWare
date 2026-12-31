import LocalizedClientLink from "@modules/common/components/localized-client-link"
import SectionHeading from "@modules/common/components/section-heading"

const SERVICE_TYPES = [
  {
    number: "01",
    name: "Server & Hosting",
    product: "Panel Pterodactyl",
    description:
      "Sewa panel Pterodactyl legal dengan pilihan masa aktif dan spesifikasi di VPS Nelsen Creative.",
    href: "/categories/panel-pterodactyl",
    linkLabel: "Lihat Panel Pterodactyl",
  },
  {
    number: "02",
    name: "Script & Source Code",
    product: "Bot WhatsApp V1 & V2",
    description:
      "Script atau source code project bot WhatsApp buatan Nelsen Creative, tersedia dengan pilihan Encrypt/No-Encrypt dan paket update.",
    href: "/categories/script-bot-whatsapp",
    linkLabel: "Lihat Script Bot WhatsApp",
  },
  {
    number: "03",
    name: "API & Credit",
    product: "SKey Credit",
    description:
      "Pengisian saldo atau credit platform SKey dengan API yang kompatibel dengan OpenAI.",
    href: "/categories/api-credit",
    linkLabel: "Lihat API & Credit",
  },
]

const ServiceTypesSection = () => {
  return (
    <section
      id="jenis-layanan"
      className="border-b border-sware-border py-10 small:py-14"
      aria-labelledby="service-types-heading"
    >
      <div className="content-container">
        <SectionHeading
          eyebrow="04 / Jenis layanan"
          title="Tiga kelompok"
          emphasis="layanan."
        />
        <ul className="grid grid-cols-1 border-t border-l border-sware-border small:grid-cols-3">
          {SERVICE_TYPES.map((service) => (
            <li key={service.number} className="min-w-0">
              <article className="flex h-full flex-col justify-between gap-6 border-r border-b border-sware-border bg-sware-raised p-6">
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-4">
                    <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-sware-brand">
                      {service.number}
                    </span>
                    <span className="eyebrow">{service.product}</span>
                  </div>
                  <h3 className="text-2xl font-semibold tracking-tight text-sware-fg">
                    {service.name}
                  </h3>
                  <p className="text-small-regular text-sware-muted">
                    {service.description}
                  </p>
                </div>
                <LocalizedClientLink
                  href={service.href}
                  className="inline-flex items-center gap-2 self-start border-b border-sware-border pb-1 font-mono text-[10px] uppercase tracking-[0.16em] text-sware-fg transition-colors hover:border-sware-brand hover:text-sware-brand"
                >
                  {service.linkLabel} <span aria-hidden="true">&rarr;</span>
                </LocalizedClientLink>
              </article>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

export default ServiceTypesSection
