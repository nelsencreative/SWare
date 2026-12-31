import type { MedusaContainer } from "@medusajs/framework/types"
import {
  ContainerRegistrationKeys,
  Modules,
} from "@medusajs/framework/utils"
import {
  createRegionsWorkflow,
  createTaxRegionsWorkflow,
  updateRegionsWorkflow,
  updateServiceZonesWorkflow,
  updateStoresWorkflow,
} from "@medusajs/medusa/core-flows"
import { DEFAULT_REGION_STORE_POLICIES } from "../lib/region-store-policies"

// Explicit local seed conversion rates. These are only used to give the
// Indonesian region an initial IDR price on the seeded demo catalog and
// shipping options; administrators can replace the IDR prices afterwards.
const IDR_PER_EUR = 17000
const IDR_PER_USD = 16000
const INDONESIA_SHIPPING_RATE_IDR = Math.round(10 * IDR_PER_EUR)

type StoreCurrencyLike = {
  currency_code: string
  is_default: boolean
  is_tax_inclusive?: boolean
}

type RegionRow = {
  id: string
  name: string
  currency_code: string
  countries?: Array<{ iso_2?: string | null } | null> | null
  payment_providers?: Array<{ id?: string | null } | null> | null
}

type FulfillmentSetRow = {
  id: string
  service_zones?: Array<{
    id: string
    geo_zones?: Array<{
      id: string
      country_code?: string | null
      type?: string | null
    } | null> | null
  } | null> | null
}

type LinkRow = {
  price_set_id: string
}

type PriceRow = {
  id: string
  price_set_id?: string | null
  currency_code?: string | null
  amount?: number | string | { numeric?: number | string } | null
}

const amountToNumber = (amount: PriceRow["amount"]): number | null => {
  if (typeof amount === "number") {
    return amount
  }

  if (typeof amount === "string") {
    const value = Number(amount)
    return Number.isFinite(value) ? value : null
  }

  if (amount && typeof amount === "object" && amount.numeric !== undefined) {
    const value = Number(amount.numeric)
    return Number.isFinite(value) ? value : null
  }

  return null
}

export default async function setupIndonesiaIdr({
  container,
}: {
  container: MedusaContainer
}) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const storeService = container.resolve(Modules.STORE)
  const pricingService = container.resolve(Modules.PRICING)
  const taxService = container.resolve(Modules.TAX)

  logger.info("Ensuring IDR currency and Indonesia region...")

  const [store] = await storeService.listStores(
    {},
    { relations: ["supported_currencies"] }
  )

  if (store) {
    const currencies = (store.supported_currencies ??
      []) as StoreCurrencyLike[]
    const hasIdr = currencies.some(
      (currency) => currency.currency_code.toLowerCase() === "idr"
    )

    if (!hasIdr) {
      await updateStoresWorkflow(container).run({
        input: {
          selector: { id: store.id },
          update: {
            supported_currencies: [
              ...currencies.map((currency) => ({
                currency_code: currency.currency_code,
                is_default: currency.is_default,
                is_tax_inclusive: currency.is_tax_inclusive,
              })),
              {
                currency_code: "idr",
                is_default: false,
              },
            ],
          },
        },
      })
      logger.info("Added IDR to store supported currencies.")
    }
  }

  const { data: regionRows } = await query.graph({
    entity: "region",
    fields: [
      "id",
      "name",
      "currency_code",
      "countries.iso_2",
      "payment_providers.id",
    ],
  })

  const regions = regionRows as RegionRow[]
  let indonesiaRegion = regions.find((region) =>
    (region.countries ?? []).some(
      (country) => country?.iso_2?.toLowerCase() === "id"
    )
  )

  if (!indonesiaRegion) {
    const { result } = await createRegionsWorkflow(container).run({
      input: {
        regions: [
          {
            name: "Indonesia",
            currency_code: "idr",
            countries: ["id"],
            payment_providers: ["pp_system_default"],
            metadata: {
              ...DEFAULT_REGION_STORE_POLICIES,
              shipping_rate: INDONESIA_SHIPPING_RATE_IDR,
            },
          },
        ],
      },
    })
    indonesiaRegion = result[0] as unknown as RegionRow
    logger.info("Created Indonesia region with IDR currency.")
  } else {
    if (indonesiaRegion.currency_code.toLowerCase() !== "idr") {
      await updateRegionsWorkflow(container).run({
        input: {
          selector: { id: indonesiaRegion.id },
          update: { currency_code: "idr" },
        },
      })
      indonesiaRegion.currency_code = "idr"
      logger.info("Updated Indonesia region currency to IDR.")
    }

    const providers = (indonesiaRegion.payment_providers ?? [])
      .map((provider) => provider?.id)
      .filter((id): id is string => Boolean(id))

    if (!providers.includes("pp_system_default")) {
      await updateRegionsWorkflow(container).run({
        input: {
          selector: { id: indonesiaRegion.id },
          update: {
            payment_providers: [...providers, "pp_system_default"],
          },
        },
      })
      logger.info("Attached manual payment provider to Indonesia region.")
    }
  }

  const existingTaxRegions = await taxService.listTaxRegions({
    country_code: "id",
  })

  if (!existingTaxRegions.length) {
    await createTaxRegionsWorkflow(container).run({
      input: [
        {
          country_code: "id",
          provider_id: "tp_system",
        },
      ],
    })
    logger.info("Created Indonesia tax region.")
  }

  const { data: fulfillmentSetRows } = await query.graph({
    entity: "fulfillment_set",
    fields: [
      "id",
      "service_zones.id",
      "service_zones.geo_zones.id",
      "service_zones.geo_zones.country_code",
      "service_zones.geo_zones.type",
    ],
  })

  const fulfillmentSets = fulfillmentSetRows as FulfillmentSetRow[]
  const serviceZone = fulfillmentSets[0]?.service_zones?.[0]

  if (serviceZone) {
    const geoZones = serviceZone.geo_zones ?? []
    const hasIndonesia = geoZones.some(
      (geoZone) => geoZone?.country_code?.toLowerCase() === "id"
    )

    if (!hasIndonesia) {
      await updateServiceZonesWorkflow(container).run({
        input: {
          selector: { id: serviceZone.id },
          update: {
            geo_zones: [
              ...geoZones
                .filter((geoZone): geoZone is NonNullable<typeof geoZone> =>
                  Boolean(geoZone)
                )
                .map((geoZone) => ({ id: geoZone.id })),
              {
                type: "country",
                country_code: "id",
              },
            ],
          },
        },
      })
      logger.info("Added Indonesia to fulfillment service zone.")
    }
  }

  const allPrices = (await pricingService.listPrices(
    {},
    { take: 10000 }
  )) as PriceRow[]
  const pricesBySet = new Map<string, PriceRow[]>()

  for (const price of allPrices) {
    if (!price.price_set_id) {
      continue
    }

    const list = pricesBySet.get(price.price_set_id) ?? []
    list.push(price)
    pricesBySet.set(price.price_set_id, list)
  }

  const { data: shippingLinksData } = await query.graph({
    entity: "shipping_option_price_set",
    fields: ["shipping_option_id", "price_set_id"],
  })
  const shippingLinks = shippingLinksData as LinkRow[]
  const shippingPriceAdds: Array<{
    priceSetId: string
    prices: Array<{ currency_code: string; amount: number }>
  }> = []

  for (const link of shippingLinks) {
    const prices = pricesBySet.get(link.price_set_id) ?? []

    if (prices.some((price) => price.currency_code === "idr")) {
      continue
    }

    const basePrice =
      prices.find((price) => price.currency_code === "eur") ??
      prices.find((price) => price.currency_code === "usd")
    const baseAmount = amountToNumber(basePrice?.amount)

    if (baseAmount === null) {
      continue
    }

    const amount = Math.round(baseAmount * IDR_PER_EUR)
    shippingPriceAdds.push({
      priceSetId: link.price_set_id,
      prices: [{ currency_code: "idr", amount }],
    })
  }

  if (shippingPriceAdds.length) {
    await pricingService.addPrices(shippingPriceAdds)
    logger.info(
      `Added IDR price to ${shippingPriceAdds.length} shipping option price set(s).`
    )
  }

  const { data: variantLinksData } = await query.graph({
    entity: "product_variant_price_set",
    fields: ["variant_id", "price_set_id"],
  })
  const variantLinks = variantLinksData as LinkRow[]
  const variantPriceAdds: Array<{
    priceSetId: string
    prices: Array<{ currency_code: string; amount: number }>
  }> = []

  for (const link of variantLinks) {
    const prices = pricesBySet.get(link.price_set_id) ?? []

    if (prices.some((price) => price.currency_code === "idr")) {
      continue
    }

    const eurPrice = prices.find((price) => price.currency_code === "eur")
    const usdPrice = prices.find((price) => price.currency_code === "usd")
    const basePrice = eurPrice ?? usdPrice
    const baseAmount = amountToNumber(basePrice?.amount)

    if (baseAmount === null) {
      continue
    }

    const rate = eurPrice ? IDR_PER_EUR : IDR_PER_USD
    variantPriceAdds.push({
      priceSetId: link.price_set_id,
      prices: [
        {
          currency_code: "idr",
          amount: Math.round(baseAmount * rate),
        },
      ],
    })
  }

  if (variantPriceAdds.length) {
    await pricingService.addPrices(variantPriceAdds)
    logger.info(
      `Added IDR price to ${variantPriceAdds.length} product variant price set(s).`
    )
  }

  logger.info("IDR and Indonesia region setup complete.")
}
