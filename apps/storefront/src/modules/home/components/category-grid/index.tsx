import { HttpTypes } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import SectionHeading from "@modules/common/components/section-heading"

const CategoryGrid = ({
  categories,
}: {
  categories: HttpTypes.StoreProductCategory[]
}) => {
  const roots = categories.filter((category) => !category.parent_category_id)

  if (!roots.length) {
    return null
  }

  return (
    <section id="categories" className="border-b border-sware-border py-10 small:py-14">
      <div className="content-container">
        <SectionHeading
          eyebrow="Departments"
          title="Shop by"
          emphasis="category"
          actionLabel="All products"
          actionHref="/store"
        />
        <ul className="grid grid-cols-1 xsmall:grid-cols-2 small:grid-cols-4 border-t border-l border-sware-border">
          {roots.map((category, index) => (
            <li
              key={category.id}
              className="border-r border-b border-sware-border"
            >
              <LocalizedClientLink
                href={`/categories/${category.handle}`}
                className="group flex h-full min-h-[168px] flex-col justify-between gap-6 p-5 small:p-6 transition-colors hover:bg-sware-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sware-brand"
              >
                <div className="flex items-start justify-between gap-4">
                  <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-sware-subtle">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span
                    aria-hidden="true"
                    className="text-sware-muted transition-all group-hover:translate-x-0.5 group-hover:text-sware-brand"
                  >
                    &rarr;
                  </span>
                </div>
                <div>
                  <h3 className="text-xl font-semibold tracking-tight text-sware-fg group-hover:text-sware-brand transition-colors">
                    {category.name}
                  </h3>
                  {category.description && (
                    <p className="mt-2 text-small-regular text-sware-muted line-clamp-2">
                      {category.description}
                    </p>
                  )}
                </div>
              </LocalizedClientLink>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

export default CategoryGrid
