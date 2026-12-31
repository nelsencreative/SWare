import { model } from "@medusajs/framework/utils"

const QrisPayment = model
  .define(
    { name: "QrisPayment", tableName: "qris_payment" },
    {
      id: model.id({ prefix: "qrispay" }).primaryKey(),
      order_id: model.text().unique(),
      status: model
        .enum([
          "PENDING",
          "CONFIRMED",
          "COMPLETED",
          "CANCELED",
          "EXPIRED",
          "REJECTED",
        ])
        .default("PENDING"),
      amount_snapshot: model.bigNumber(),
      currency_code: model.text(),
      raw_payload_snapshot: model.text(),
      customer_note: model.text().nullable(),
      rejection_note: model.text().nullable(),
      admin_note: model.text().nullable(),
      payment_proof_key: model.text().nullable(),
      payment_proof_name: model.text().nullable(),
      payment_proof_mime: model.text().nullable(),
      payment_proof_size: model.number().nullable(),
      payment_proof_uploaded_at: model.dateTime().nullable(),
      payment_confirmation_at: model.dateTime().nullable(),
      expires_at: model.dateTime(),
      confirmed_at: model.dateTime().nullable(),
      completed_at: model.dateTime().nullable(),
      canceled_at: model.dateTime().nullable(),
      rejected_at: model.dateTime().nullable(),
      expired_at: model.dateTime().nullable(),
    }
  )
  .indexes([{ on: ["status", "expires_at"] }])

export default QrisPayment
