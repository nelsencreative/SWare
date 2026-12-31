import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261225223349 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "qris_payment" drop constraint if exists "qris_payment_status_check";`);

    this.addSql(`alter table if exists "qris_payment" add column if not exists "completed_at" timestamptz null;`);
    this.addSql(`alter table if exists "qris_payment" add constraint "qris_payment_status_check" check("status" in ('PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELED', 'EXPIRED', 'REJECTED'));`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table if exists "qris_payment" drop constraint if exists "qris_payment_status_check";`);

    this.addSql(`alter table if exists "qris_payment" drop column if exists "completed_at";`);

    this.addSql(`alter table if exists "qris_payment" add constraint "qris_payment_status_check" check("status" in ('PENDING', 'CONFIRMED', 'CANCELED', 'EXPIRED', 'REJECTED'));`);
  }

}
