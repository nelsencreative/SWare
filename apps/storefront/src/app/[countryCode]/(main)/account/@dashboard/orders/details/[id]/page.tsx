import { retrieveCustomer } from "@lib/data/customer"
import { retrieveOrder } from "@lib/data/orders"
import { retrieveOrderDownloads, retrieveQrisPayment } from "@lib/data/qris"
import {
  listOrderHelpReports,
  retrieveOrderTestimonial,
} from "@lib/data/feedback"
import OrderDetailsTemplate from "@modules/order/templates/order-details-template"
import { Metadata } from "next"
import { notFound } from "next/navigation"

type Props = {
  params: Promise<{ id: string }>
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params
  const order = await retrieveOrder(params.id).catch(() => null)

  if (!order) {
    notFound()
  }

  return {
    title: `Order #${order.display_id}`,
    description: `View your order`,
  }
}

export default async function OrderDetailPage(props: Props) {
  const params = await props.params
  const [order, customer] = await Promise.all([
    retrieveOrder(params.id).catch(() => null),
    retrieveCustomer().catch(() => null),
  ])

  if (!order) {
    notFound()
  }

  if (customer && order.customer_id && customer.id !== order.customer_id) {
    notFound()
  }

  const [qrisPayment, downloads, testimonial, helpReports] = await Promise.all([
    retrieveQrisPayment(order.id),
    retrieveOrderDownloads(order.id),
    retrieveOrderTestimonial(order.id),
    listOrderHelpReports(order.id),
  ])

  const customerName = [customer?.first_name, customer?.last_name]
    .filter(Boolean)
    .join(" ")
    .trim() || customer?.email || ""

  return (
    <OrderDetailsTemplate
      order={order}
      qrisPayment={qrisPayment}
      downloads={downloads}
      testimonial={testimonial}
      helpReports={helpReports}
      customerName={customerName}
    />
  )
}
