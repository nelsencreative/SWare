const Ticker = () => {
  const items = [
    "SWARE STOREFRONT",
    "ALL PRODUCTS",
    "SHIPPING & RETURNS",
    "CURATED CATALOG",
  ]

  return (
    <div
      className="bg-sware-brand text-white border-b border-sware-brand"
      aria-label="Store announcements"
    >
      <div className="content-container h-8 flex items-center justify-center gap-4 overflow-hidden">
        {items.map((item, index) => (
          <span
            key={item}
            className={`font-mono text-[10px] uppercase tracking-[0.2em] whitespace-nowrap ${
              index > 1 ? "hidden xsmall:inline-flex" : "inline-flex"
            } items-center gap-4`}
          >
            {index > 0 && (
              <span className="text-white" aria-hidden="true">
                /
              </span>
            )}
            {item}
          </span>
        ))}
      </div>
    </div>
  )
}

export default Ticker
