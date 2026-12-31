import {
  Button,
  Checkbox,
  FocusModal,
  Input,
  Text,
} from "@medusajs/ui"
import { useState } from "react"

export type EntitySelectorItem = {
  id: string
  title: string
  subtitle?: string
  image?: string | null
}

type EntitySelectorModalProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  items: EntitySelectorItem[]
  selectedIds: string[]
  onConfirm: (ids: string[]) => void
  emptyText?: string
}

const EntitySelectorModal = ({
  open,
  onOpenChange,
  title,
  description,
  items,
  selectedIds,
  onConfirm,
  emptyText = "Tidak ada data.",
}: EntitySelectorModalProps) => {
  const [tempSelected, setTempSelected] = useState<string[]>(selectedIds)
  const [search, setSearch] = useState("")

  const toggle = (id: string) => {
    setTempSelected((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  const filtered = items.filter((item) => {
    const keyword = search.trim().toLowerCase()
    if (!keyword) return true
    return `${item.title} ${item.subtitle ?? ""}`
      .toLowerCase()
      .includes(keyword)
  })

  return (
    <FocusModal
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setTempSelected(selectedIds)
          setSearch("")
        }
        onOpenChange(next)
      }}
    >
      <FocusModal.Content>
        <FocusModal.Header>
          <FocusModal.Title>{title}</FocusModal.Title>
        </FocusModal.Header>
        <FocusModal.Body className="flex flex-col gap-y-4 overflow-y-auto p-6">
          {description && (
            <Text size="small" className="text-ui-fg-subtle">
              {description}
            </Text>
          )}
          <Input
            placeholder="Cari..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {filtered.length ? (
              filtered.map((item) => {
                const checked = tempSelected.includes(item.id)
                return (
                  <button
                    type="button"
                    key={item.id}
                    onClick={() => toggle(item.id)}
                    className={`flex items-center gap-3 rounded-md border p-3 text-left transition-colors ${
                      checked
                        ? "border-ui-border-interactive bg-ui-bg-interactive/10"
                        : "border-ui-border-base hover:bg-ui-bg-subtle"
                    }`}
                    data-testid={`selector-item-${item.id}`}
                  >
                    <Checkbox
                      checked={checked}
                      onCheckedChange={() => toggle(item.id)}
                      onClick={(event) => event.stopPropagation()}
                      aria-label={`Pilih ${item.title}`}
                    />
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.title}
                        className="h-12 w-12 shrink-0 rounded-md border border-ui-border-base object-cover"
                      />
                    ) : (
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md border border-ui-border-base bg-ui-bg-subtle font-mono text-[10px] uppercase text-ui-fg-subtle">
                        IMG
                      </div>
                    )}
                    <div className="min-w-0">
                      <Text size="small" className="font-medium break-words">
                        {item.title}
                      </Text>
                      {item.subtitle && (
                        <Text
                          size="small"
                          className="text-ui-fg-subtle break-all"
                        >
                          {item.subtitle}
                        </Text>
                      )}
                    </div>
                  </button>
                )
              })
            ) : (
              <Text size="small" className="text-ui-fg-subtle">
                {emptyText}
              </Text>
            )}
          </div>
        </FocusModal.Body>
        <FocusModal.Footer>
          <Button
            variant="secondary"
            onClick={() => onOpenChange(false)}
            type="button"
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              onConfirm(tempSelected)
              onOpenChange(false)
            }}
            data-testid="selector-confirm-button"
          >
            Confirm ({tempSelected.length})
          </Button>
        </FocusModal.Footer>
      </FocusModal.Content>
    </FocusModal>
  )
}

export default EntitySelectorModal
