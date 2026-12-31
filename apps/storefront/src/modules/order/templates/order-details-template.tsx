"use client"

import { XMark } from "@medusajs/icons"
import { HttpTypes } from "@medusajs/types"
import type { StoreQrisPayment } from "@lib/util/qris"
import type { StoreOrderDownloads } from "@lib/util/downloads"
import type { StoreHelpReport, StoreTestimonial } from "@lib/util/feedback"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import NeedHelp from "@modules/common/components/need-help"
import DigitalDownloads from "@modules/order/components/digital-downloads"
import Help from "@modules/order/components/help"
import Items from "@modules/order/components/items"
import OrderDetails from "@modules/order/components/order-details"
import OrderHelpReports from "@modules/order/components/order-help-reports"
import OrderSummary from "@modules/order/components/order-summary"
import QrisPayment from "@modules/order/components/qris-payment"
import ShippingDetails from "@modules/order/components/shipping-details"
import TestimonialSection from "@modules/order/components/testimonial-section"
import React from "react"

type OrderDetailsTemplateProps = {
  order: HttpTypes.StoreOrder
  qrisPayment?: StoreQrisPayment | null
  downloads?: StoreOrderDownloads | null
  testimonial?: StoreTestimonial | null
  helpReports?: StoreHelpReport[]
  customerName?: string
}

const OrderDetailsTemplate: React.FC<OrderDetailsTemplateProps> = ({
  order,
  qrisPayment,
  downloads,
  testimonial,
  helpReports = [],
  customerName = "",
}) => {
  const isCompleted = qrisPayment?.status === "COMPLETED"

  return (
    <div className="flex flex-col justify-center gap-y-4">
      <div className="flex gap-2 justify-between items-center">
        <h1 className="text-2xl-semi">Order details</h1>
        <LocalizedClientLink
          href="/account/orders"
          className="flex gap-2 items-center text-ui-fg-subtle hover:text-ui-fg-base"
          data-testid="back-to-overview-button"
        >
          <XMark /> Back to overview
        </LocalizedClientLink>
      </div>
      <div
        className="flex flex-col gap-4 h-full bg-transparent w-full"
        data-testid="order-details-container"
      >
        <OrderDetails order={order} showStatus />
        <Items order={order} />
        {(order.shipping_address || (order.shipping_methods?.length ?? 0) > 0) && (
          <ShippingDetails order={order} />
        )}
        <OrderSummary order={order} />
        <QrisPayment order={order} payment={qrisPayment ?? null} />
        <DigitalDownloads order={order} downloads={downloads ?? null} />
        <TestimonialSection
          orderId={order.id}
          completed={isCompleted}
          existingTestimonial={testimonial ?? null}
          defaultName={customerName}
        />
        {!isCompleted && <NeedHelp source="order" orderId={order.id} />}
        <OrderHelpReports reports={helpReports} />
        <Help />
      </div>
    </div>
  )
}

export default OrderDetailsTemplate
