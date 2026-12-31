import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261225001720 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "qris_payment" add column if not exists "payment_proof_key" text null, add column if not exists "payment_proof_name" text null, add column if not exists "payment_proof_mime" text null, add column if not exists "payment_proof_size" integer null, add column if not exists "payment_proof_uploaded_at" timestamptz null, add column if not exists "payment_confirmation_at" timestamptz null;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table if exists "qris_payment" drop column if exists "payment_proof_key", drop column if exists "payment_proof_name", drop column if exists "payment_proof_mime", drop column if exists "payment_proof_size", drop column if exists "payment_proof_uploaded_at", drop column if exists "payment_confirmation_at";`);
  }

}
