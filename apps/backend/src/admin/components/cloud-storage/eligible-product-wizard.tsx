"use client"

import { Button, Checkbox, FocusModal, Input, Text } from "@medusajs/ui"
import { useMemo, useState } from "react"
import type {
  AdminCloudOptionLink,
  AdminProductOption,
} from "../../lib/cloud-api"

type EligibleProductWizardProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  products: AdminProductOption[]
  selectedProductIds: string[]
  selectedOptionLinks: AdminCloudOptionLink[]
  onConfirm: (data: {
    productIds: string[]
    optionLinks: AdminCloudOptionLink[]
  }) => void
}

const productOptions = (product: AdminProductOption) => {
  return (product.options ?? [])
    .map((option) => ({
      id: option.id,
      title: option.title,
      values: (option.values ?? []).map((value) => ({
        id: value.id,
        value: value.value,
      })),
    }))
    .filter((option) => option.id && option.title)
}

const allOptionLinksForProduct = (
  product: AdminProductOption
): AdminCloudOptionLink[] => {
  return productOptions(product).flatMap((option) =>
    option.values.map((value) => ({
      product_id: product.id,
      option_id: option.id,
      option_value_id: value.id,
    }))
  )
}

const EligibleProductWizard = ({
  open,
  onOpenChange,
  products,
  selectedProductIds,
  selectedOptionLinks,
  onConfirm,
}: EligibleProductWizardProps) => {
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [search, setSearch] = useState("")
  const [productIds, setProductIds] = useState<string[]>(selectedProductIds)
  const [optionLinks, setOptionLinks] =
    useState<AdminCloudOptionLink[]>(selectedOptionLinks)

  const filteredProducts = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    if (!keyword) return products
    return products.filter((product) =>
      `${product.title} ${product.handle ?? ""}`
        .toLowerCase()
        .includes(keyword)
    )
  }, [products, search])

  const selectedProducts = products.filter((product) =>
    productIds.includes(product.id)
  )

  const toggleProduct = (product: AdminProductOption) => {
    setProductIds((prev) => {
      if (prev.includes(product.id)) {
        setOptionLinks((links) =>
          links.filter((link) => link.product_id !== product.id)
        )
        return prev.filter((id) => id !== product.id)
      }
      setOptionLinks((links) => {
        const others = links.filter((link) => link.product_id !== product.id)
        return [...others, ...allOptionLinksForProduct(product)]
      })
      return [...prev, product.id]
    })
  }

  const toggleValue = (
    product: AdminProductOption,
    optionId: string,
    valueId: string
  ) => {
    setOptionLinks((prev) => {
      const exists = prev.some(
        (link) =>
          link.product_id === product.id &&
          link.option_value_id === valueId
      )
      if (exists) {
        return prev.filter(
          (link) =>
            !(
              link.product_id === product.id &&
              link.option_value_id === valueId
            )
        )
      }
      return [
        ...prev,
        {
          product_id: product.id,
          option_id: optionId,
          option_value_id: valueId,
        },
      ]
    })
  }

  const toggleOptionAll = (
    product: AdminProductOption,
    optionId: string,
    valueIds: string[]
  ) => {
    const allSelected = valueIds.every((valueId) =>
      optionLinks.some(
        (link) =>
          link.product_id === product.id &&
          link.option_value_id === valueId
      )
    )
    setOptionLinks((prev) => {
      const withoutOption = prev.filter(
        (link) =>
          !(link.product_id === product.id && link.option_id === optionId)
      )
      if (allSelected) {
        return withoutOption
      }
      return [
        ...withoutOption,
        ...valueIds.map((valueId) => ({
          product_id: product.id,
          option_id: optionId,
          option_value_id: valueId,
        })),
      ]
    })
  }

  const setAllOptionsForProduct = (
    product: AdminProductOption,
    select: boolean
  ) => {
    setOptionLinks((prev) => {
      const others = prev.filter((link) => link.product_id !== product.id)
      if (!select) return others
      return [...others, ...allOptionLinksForProduct(product)]
    })
  }

  const allValuesForAllSelected = selectedProducts.flatMap((product) =>
    allOptionLinksForProduct(product)
  )

  const handleConfirm = () => {
    const validProductIds = new Set(productIds)
    onConfirm({
      productIds,
      optionLinks: optionLinks.filter((link) =>
        validProductIds.has(link.product_id)
      ),
    })
    onOpenChange(false)
  }

  return (
    <FocusModal
      open={open}
      onOpenChange={(next) => {
        if (!next) onOpenChange(false)
      }}
    >
      <FocusModal.Content>
        <FocusModal.Header>
          <FocusModal.Title>Konfigurasi Eligible Product</FocusModal.Title>
        </FocusModal.Header>
        <FocusModal.Body className="flex flex-col gap-y-5 overflow-y-auto p-6">
          <div className="flex flex-wrap items-center gap-2 text-ui-fg-subtle">
            {[
              { id: 1, label: "1. Pilih Produk" },
              { id: 2, label: "2. Pilih Opsi" },
              { id: 3, label: "3. Konfirmasi" },
            ].map((item) => (
              <span
                key={item.id}
                className={`rounded-full border px-3 py-1 font-mono text-[11px] uppercase tracking-wide ${
                  step === item.id
                    ? "border-ui-border-interactive text-ui-fg-base"
                    : "border-ui-border-base text-ui-fg-subtle"
                }`}
                data-testid={`eligible-wizard-step-${item.id}`}
              >
                {item.label}
              </span>
            ))}
          </div>

          {step === 1 && (
            <div className="flex flex-col gap-y-4">
              <Text size="small" className="text-ui-fg-subtle">
                Pilih satu atau beberapa produk. Setelah produk dipilih, atur
                opsi/varian pada langkah berikutnya.
              </Text>
              <Input
                placeholder="Cari produk..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                data-testid="eligible-wizard-search"
              />
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  size="small"
                  variant="secondary"
                  onClick={() => {
                    const ids = new Set(productIds)
                    const links = [...optionLinks]
                    for (const product of filteredProducts) {
                      if (ids.has(product.id)) continue
                      ids.add(product.id)
                      links.push(...allOptionLinksForProduct(product))
                    }
                    setProductIds(Array.from(ids))
                    setOptionLinks(links)
                  }}
                  data-testid="eligible-wizard-select-all"
                >
                  Pilih semua{search ? " hasil" : ""} ({filteredProducts.length})
                </Button>
                <Text size="small" className="text-ui-fg-subtle">
                  {productIds.length} produk dipilih
                </Text>
              </div>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {filteredProducts.map((product) => {
                  const checked = productIds.includes(product.id)
                  const options = productOptions(product)
                  const valuesCount = options.reduce(
                    (sum, option) => sum + option.values.length,
                    0
                  )
                  return (
                    <button
                      type="button"
                      key={product.id}
                      onClick={() => toggleProduct(product)}
                      className={`flex items-center gap-3 rounded-md border p-3 text-left transition-colors ${
                        checked
                          ? "border-ui-border-interactive bg-ui-bg-interactive/10"
                          : "border-ui-border-base hover:bg-ui-bg-subtle"
                      }`}
                      data-testid={`eligible-product-item-${product.id}`}
                    >
                      <Checkbox
                        checked={checked}
                        onCheckedChange={() => toggleProduct(product)}
                        onClick={(event) => event.stopPropagation()}
                        aria-label={`Pilih ${product.title}`}
                      />
                      {product.thumbnail ? (
                        <img
                          src={product.thumbnail}
                          alt={product.title}
                          className="h-12 w-12 shrink-0 rounded-md border border-ui-border-base object-cover"
                        />
                      ) : (
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md border border-ui-border-base bg-ui-bg-subtle font-mono text-[10px] uppercase text-ui-fg-subtle">
                          IMG
                        </div>
                      )}
                      <div className="min-w-0">
                        <Text size="small" className="font-medium">
                          {product.title}
                        </Text>
                        <Text size="small" className="text-ui-fg-subtle">
                          {options.length
                            ? `${options.length} opsi · ${valuesCount} pilihan`
                            : "Tanpa opsi"}
                          {product.handle ? ` · /${product.handle}` : ""}
                        </Text>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="flex flex-col gap-y-4">
              <Text size="small" className="text-ui-fg-subtle">
                Pilih opsi/pilihan yang eligible untuk tiap produk. Jika semua
                pilihan pada sebuah opsi dipilih, seluruh varian untuk opsi
                tersebut eligible. Jika tidak ada opsi dipilih pada produk,
                semua varian produk tersebut eligible.
              </Text>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  size="small"
                  variant="secondary"
                  onClick={() => setOptionLinks(allValuesForAllSelected)}
                  data-testid="eligible-wizard-select-all-options"
                >
                  Pilih semua opsi untuk semua produk
                </Button>
                <Button
                  type="button"
                  size="small"
                  variant="secondary"
                  onClick={() => setOptionLinks([])}
                  data-testid="eligible-wizard-clear-all-options"
                >
                  Kosongkan semua opsi
                </Button>
              </div>
              {selectedProducts.length === 0 ? (
                <Text size="small" className="text-ui-fg-subtle">
                  Belum ada produk dipilih. Kembali ke langkah 1.
                </Text>
              ) : (
                <div className="flex flex-col gap-y-4">
                  {selectedProducts.map((product) => {
                    const options = productOptions(product)
                    const productLinkCount = optionLinks.filter(
                      (link) => link.product_id === product.id
                    ).length
                    return (
                      <div
                        key={product.id}
                        className="rounded-md border border-ui-border-base p-4"
                        data-testid={`eligible-options-product-${product.id}`}
                      >
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <Text size="small" className="font-medium">
                              {product.title}
                            </Text>
                            <Text size="small" className="text-ui-fg-subtle">
                              {productLinkCount
                                ? `${productLinkCount} pilihan opsi dipilih`
                                : "Semua varian eligible"}
                            </Text>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              type="button"
                              size="small"
                              variant="secondary"
                              onClick={() =>
                                setAllOptionsForProduct(product, true)
                              }
                            >
                              Pilih semua opsi
                            </Button>
                            <Button
                              type="button"
                              size="small"
                              variant="secondary"
                              onClick={() =>
                                setAllOptionsForProduct(product, false)
                              }
                            >
                              Kosongkan
                            </Button>
                          </div>
                        </div>
                        {options.length === 0 ? (
                          <Text size="small" className="text-ui-fg-subtle">
                            Produk ini tidak memiliki opsi; berlaku untuk semua
                            varian.
                          </Text>
                        ) : (
                          <div className="flex flex-col gap-y-3">
                            {options.map((option) => {
                              const values = option.values
                              const allSelected = values.every((value) =>
                                optionLinks.some(
                                  (link) =>
                                    link.product_id === product.id &&
                                    link.option_value_id === value.id
                                )
                              )
                              return (
                                <div
                                  key={option.id}
                                  className="rounded-md bg-ui-bg-subtle p-3"
                                >
                                  <div className="mb-2 flex items-center justify-between gap-2">
                                    <Text size="small" className="font-medium">
                                      {option.title}
                                    </Text>
                                    {values.length > 0 && (
                                      <Button
                                        type="button"
                                        size="small"
                                        variant="transparent"
                                        onClick={() =>
                                          toggleOptionAll(
                                            product,
                                            option.id,
                                            values.map((value) => value.id)
                                          )
                                        }
                                      >
                                        {allSelected
                                          ? "Kosongkan opsi ini"
                                          : "Pilih semua"}
                                      </Button>
                                    )}
                                  </div>
                                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                    {values.map((value) => {
                                      const checked = optionLinks.some(
                                        (link) =>
                                          link.product_id === product.id &&
                                          link.option_value_id === value.id
                                      )
                                      return (
                                        <label
                                          key={value.id}
                                          className="flex cursor-pointer items-center gap-2"
                                          data-testid={`eligible-option-value-${value.id}`}
                                        >
                                          <Checkbox
                                            checked={checked}
                                            onCheckedChange={() =>
                                              toggleValue(
                                                product,
                                                option.id,
                                                value.id
                                              )
                                            }
                                          />
                                          <Text size="small">
                                            {value.value}
                                          </Text>
                                        </label>
                                      )
                                    })}
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="flex flex-col gap-y-4">
              <Text size="small" className="text-ui-fg-subtle">
                Ringkasan konfigurasi eligible product. Konfirmasi untuk
                menyimpan pengaturan.
              </Text>
              <div className="flex flex-col gap-y-3">
                {selectedProducts.map((product) => {
                  const options = productOptions(product)
                  const links = optionLinks.filter(
                    (link) => link.product_id === product.id
                  )
                  const summary = options
                    .map((option) => {
                      const selectedValues = option.values
                        .filter((value) =>
                          links.some(
                            (link) =>
                              link.option_id === option.id &&
                              link.option_value_id === value.id
                          )
                        )
                        .map((value) => value.value)
                      if (!selectedValues.length) return null
                      return `${option.title}: ${selectedValues.join(", ")}`
                    })
                    .filter(Boolean)
                  return (
                    <div
                      key={product.id}
                      className="rounded-md border border-ui-border-base p-3"
                    >
                      <Text size="small" className="font-medium">
                        {product.title}
                      </Text>
                      <Text
                        size="small"
                        className="text-ui-fg-subtle"
                        data-testid={`eligible-summary-${product.id}`}
                      >
                        {summary.length
                          ? summary.join(" · ")
                          : "Semua varian (tanpa batas opsi)"}
                      </Text>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </FocusModal.Body>
        <FocusModal.Footer>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              if (step === 1) {
                onOpenChange(false)
              } else {
                setStep((prev) => (prev === 3 ? 2 : 1))
              }
            }}
          >
            {step === 1 ? "Cancel" : "Back"}
          </Button>
          {step < 3 ? (
            <Button
              type="button"
              variant="primary"
              onClick={() => setStep((prev) => (prev === 1 ? 2 : 3))}
              disabled={step === 1 && productIds.length === 0}
              data-testid="eligible-wizard-next"
            >
              Next
            </Button>
          ) : (
            <Button
              type="button"
              variant="primary"
              onClick={handleConfirm}
              data-testid="eligible-wizard-confirm"
            >
              Confirm ({productIds.length} produk)
            </Button>
          )}
        </FocusModal.Footer>
      </FocusModal.Content>
    </FocusModal>
  )
}

export default EligibleProductWizard
