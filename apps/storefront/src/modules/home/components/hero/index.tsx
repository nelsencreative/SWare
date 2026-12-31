import LocalizedClientLink from "@modules/common/components/localized-client-link"
import Marquee from "@modules/home/components/marquee"
import PlaceholderPanel from "@modules/home/components/cards/placeholder-panel"
import type { HttpTypes } from "@medusajs/types"

const HERO_PLACEHOLDERS = Array.from({ length: 5 }, (_, index) => index)

const Hero = ({
  categories,
}: {
  categories: HttpTypes.StoreProductCategory[]
}) => {
  const roots = categories
    .filter((category) => !category.parent_category_id)
    .slice(0, 4)
  return (
    <section className="border-b border-sware-border" aria-labelledby="hero-heading">
      <div className="content-container">
        <div className="grid grid-cols-1 small:grid-cols-12">
          <div className="small:col-span-8 py-12 small:py-24 small:pr-10 small:border-r border-sware-border flex flex-col justify-center gap-8">
            <span className="eyebrow">SWare / Nelsen Creative</span>
            <h1
              id="hero-heading"
              className="text-[2.75rem] leading-[0.92] xsmall:text-6xl small:text-7xl large:text-8xl font-semibold uppercase tracking-[-0.045em] text-sware-fg"
            >
              One place,
              <br />
              <span className="font-serif italic font-normal normal-case text-sware-brand tracking-[-0.02em]">
                everything is there.
              </span>
            </h1>
            <p className="max-w-xl text-base-regular text-sware-muted">
              Temukan layanan server, source code bot, dan solusi API digital
              dari Nelsen Creative dalam satu tempat.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <LocalizedClientLink
                href="/store"
                className="inline-flex h-12 items-center justify-center rounded-none bg-sware-brand px-6 text-sm font-medium uppercase tracking-[0.08em] text-white transition-colors hover:bg-sware-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sware-brand focus-visible:ring-offset-2 focus-visible:ring-offset-sware-bg"
              >
                Jelajahi Produk
              </LocalizedClientLink>
              <a
                href="#layanan"
                className="inline-flex h-12 items-center border border-sware-border px-6 font-mono text-[11px] uppercase tracking-[0.16em] text-sware-fg transition-colors hover:border-sware-brand hover:text-sware-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sware-brand focus-visible:ring-offset-2 focus-visible:ring-offset-sware-bg"
              >
                Lihat Layanan
              </a>
            </div>
          </div>

          <div className="hidden small:flex small:col-span-4 flex-col justify-between py-24">
            <div>
              <div className="flex items-center justify-between border-b border-sware-border pb-3 pl-10">
                <span className="eyebrow">Kategori layanan</span>
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-sware-subtle">
                  SWare
                </span>
              </div>
              <ul className="divide-y divide-sware-border">
                {roots.length ? (
                  roots.map((category, index) => (
                    <li key={category.id} className="flex flex-col gap-1 py-4 pl-10">
                      <span className="font-mono text-[10px] text-sware-subtle">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="text-lg font-medium tracking-tight text-sware-fg">
                        {category.name}
                      </span>
                      {category.description && (
                        <span className="text-small-regular text-sware-muted line-clamp-2">
                          {category.description}
                        </span>
                      )}
                    </li>
                  ))
                ) : (
                  <li className="py-4 pl-10 text-small-regular text-sware-muted">
                    Jelajahi katalog produk digital SWare.
                  </li>
                )}
              </ul>
            </div>
            <div className="flex items-center justify-between border-t border-sware-border pt-3 pl-10 font-mono text-[10px] uppercase tracking-[0.16em] text-sware-subtle">
              <span>Nelsen Creative</span>
              <span className="text-sware-brand">/ 01</span>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-sware-border bg-sware-surface py-5 small:py-6">
        <Marquee ariaLabel="Preview gambar layanan" duration="40s">
          {HERO_PLACEHOLDERS.map((index) => (
            <PlaceholderPanel key={index} />
          ))}
        </Marquee>
      </div>
    </section>
  )
}

export default Hero
