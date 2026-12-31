import type { HttpTypes } from "@medusajs/types"
import type { StoreOrderDownloads } from "@lib/util/downloads"
import { formatFileSize } from "@lib/util/downloads"
import { Heading, Text } from "@modules/common/components/ui"

type DigitalDownloadsProps = {
  order: HttpTypes.StoreOrder
  downloads: StoreOrderDownloads | null
}

const DigitalDownloads = ({ order, downloads }: DigitalDownloadsProps) => {
  if (!downloads) {
    return null
  }

  const { files, blocked } = downloads

  if (!files.length && !blocked) {
    return null
  }

  return (
    <section
      className="border border-sware-border bg-sware-raised"
      data-testid="digital-downloads-section"
    >
      <div className="border-b border-sware-border p-5">
        <span className="eyebrow">Order files</span>
        <Heading level="h2" className="mt-1 text-3xl-regular">
          Digital Downloads
        </Heading>
      </div>

      <div className="flex flex-col gap-4 p-5">
        {blocked && (
          <div
            className="border border-red-500/40 bg-red-500/10 p-4"
            role="alert"
            data-testid="downloads-blocked-message"
          >
            <Text className="text-sm font-medium text-red-700 dark:text-red-300">
              Sorry you are blocked, contact admin for help
            </Text>
          </div>
        )}

        {files.length > 0 && (
          <ul className="divide-y divide-sware-border border border-sware-border">
            {files.map((file) => (
              <li
                key={file.id}
                className="flex flex-col gap-4 p-4 small:flex-row small:items-center small:justify-between"
                data-testid={`digital-download-${file.id}`}
              >
                <div className="min-w-0">
                  <Text className="truncate text-sm font-semibold text-sware-fg">
                    {file.name}
                  </Text>
                  <Text className="mt-1 font-mono text-[10px] uppercase tracking-[0.14em] text-sware-muted">
                    v{file.version} · {file.format.toUpperCase()} ·{" "}
                    {formatFileSize(file.size)}
                  </Text>
                </div>
                <a
                  href={`/api/cloud-download/${order.id}/${file.id}`}
                  className="inline-flex h-10 shrink-0 items-center justify-center border border-sware-border px-4 font-mono text-[10px] uppercase tracking-[0.14em] text-sware-fg transition-colors hover:border-sware-brand hover:text-sware-brand"
                  data-testid={`download-file-button-${file.id}`}
                >
                  Download
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

export default DigitalDownloads
