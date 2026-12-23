"use client"

import Back from "@modules/common/icons/back"
import FastDelivery from "@modules/common/icons/fast-delivery"
import Refresh from "@modules/common/icons/refresh"

import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { HttpTypes } from "@medusajs/types"
import Accordion from "./accordion"

type ProductTabsProps = {
  product: HttpTypes.StoreProduct
}

const ProductTabs = ({ product }: ProductTabsProps) => {
  const tabs = [
    {
      label: "Product information",
      component: <ProductInfoTab product={product} />,
    },
    {
      label: "Shipping & returns",
      component: <ShippingInfoTab />,
    },
  ]

  return (
    <div className="w-full">
      <Accordion type="multiple">
        {tabs.map((tab, i) => (
          <Accordion.Item
            key={i}
            title={tab.label}
            headingSize="medium"
            value={tab.label}
            className="small:pl-10"
          >
            {tab.component}
          </Accordion.Item>
        ))}
      </Accordion>
    </div>
  )
}

const ProductInfoTab = ({ product }: ProductTabsProps) => {
  return (
    <div className="text-small-regular py-5">
      <dl className="grid grid-cols-2 gap-x-8 gap-y-4">
        <div>
          <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-sware-muted">
            Material
          </dt>
          <dd className="mt-1 text-sware-fg">
            {product.material ? product.material : "-"}
          </dd>
        </div>
        <div>
          <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-sware-muted">
            Country of origin
          </dt>
          <dd className="mt-1 text-sware-fg">
            {product.origin_country ? product.origin_country : "-"}
          </dd>
        </div>
        <div>
          <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-sware-muted">
            Type
          </dt>
          <dd className="mt-1 text-sware-fg">
            {product.type ? product.type.value : "-"}
          </dd>
        </div>
        <div>
          <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-sware-muted">
            Weight
          </dt>
          <dd className="mt-1 text-sware-fg">
            {product.weight ? `${product.weight} g` : "-"}
          </dd>
        </div>
        <div className="col-span-2">
          <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-sware-muted">
            Dimensions
          </dt>
          <dd className="mt-1 text-sware-fg">
            {product.length && product.width && product.height
              ? `${product.length}L x ${product.width}W x ${product.height}H`
              : "-"}
          </dd>
        </div>
      </dl>
    </div>
  )
}

const ShippingInfoTab = () => {
  return (
    <div className="text-small-regular py-5">
      <div className="grid grid-cols-1 gap-5">
        <LocalizedClientLink
          href="/shipping"
          className="flex items-start gap-x-3 group"
        >
          <FastDelivery className="shrink-0 text-sware-brand" />
          <div>
            <span className="font-medium text-sware-fg group-hover:text-sware-brand transition-colors">
              Shipping information
            </span>
            <p className="mt-1 text-sware-muted">
              See the shipping options and rates configured for your region.
            </p>
          </div>
        </LocalizedClientLink>
        <LocalizedClientLink
          href="/returns"
          className="flex items-start gap-x-3 group"
        >
          <Refresh className="shrink-0 text-sware-brand" />
          <div>
            <span className="font-medium text-sware-fg group-hover:text-sware-brand transition-colors">
              Return policy
            </span>
            <p className="mt-1 text-sware-muted">
              Review the return window and terms for your region.
            </p>
          </div>
        </LocalizedClientLink>
        <div className="flex items-start gap-x-3">
          <Back className="shrink-0 text-sware-brand" />
          <div>
            <span className="font-medium text-sware-fg">Orders</span>
            <p className="mt-1 text-sware-muted">
              Order history and details are available in your account.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ProductTabs
