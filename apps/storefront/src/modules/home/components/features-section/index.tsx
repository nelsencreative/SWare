import SectionHeading from "@modules/common/components/section-heading"
import FeatureCard from "@modules/home/components/cards/feature-card"

const FEATURES = [
  {
    title: "Layanan digital terpusat",
    description:
      "Server, script bot, dan credit API tersedia dalam satu katalog SWare.",
  },
  {
    title: "Variasi paket dan spesifikasi",
    description:
      "Pilih masa aktif, spesifikasi panel, source code, paket update, atau nominal credit sesuai kebutuhan.",
  },
  {
    title: "Informasi sebelum membeli",
    description:
      "Deskripsi, pilihan opsi, dan harga tampil di halaman produk sebelum masuk ke checkout.",
  },
  {
    title: "Pemesanan terpusat",
    description:
      "Checkout, pembayaran, dan riwayat order tercatat melalui satu platform.",
  },
  {
    title: "Informasi order dan status",
    description:
      "Detail order dan status pembayaran dapat diperiksa kembali setelah pemesanan.",
  },
]

const FeaturesSection = () => {
  return (
    <section
      id="fitur"
      className="border-b border-sware-border py-10 small:py-14"
      aria-labelledby="features-heading"
    >
      <div className="content-container">
        <SectionHeading
          eyebrow="03 / Fitur"
          title="Dirancang untuk"
          emphasis="kejelasan."
        />
        <ul className="grid grid-cols-1 border-t border-l border-sware-border xsmall:grid-cols-2 small:grid-cols-5">
          {FEATURES.map((feature, index) => (
            <li key={feature.title} className="min-w-0">
              <FeatureCard
                index={String(index + 1).padStart(2, "0")}
                title={feature.title}
                description={feature.description}
              />
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

export default FeaturesSection
