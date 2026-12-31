import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261224012501 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "qris_payment" drop constraint if exists "qris_payment_order_id_unique";`);
    this.addSql(`create table if not exists "qris_payment" ("id" text not null, "order_id" text not null, "status" text check ("status" in ('PENDING', 'CONFIRMED', 'CANCELED', 'EXPIRED', 'REJECTED')) not null default 'PENDING', "amount_snapshot" numeric not null, "currency_code" text not null, "raw_payload_snapshot" text not null, "customer_note" text null, "rejection_note" text null, "expires_at" timestamptz not null, "confirmed_at" timestamptz null, "canceled_at" timestamptz null, "rejected_at" timestamptz null, "expired_at" timestamptz null, "raw_amount_snapshot" jsonb not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "qris_payment_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_qris_payment_order_id_unique" ON "qris_payment" ("order_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_qris_payment_deleted_at" ON "qris_payment" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_qris_payment_status_expires_at" ON "qris_payment" ("status", "expires_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "qris_payment_history" ("id" text not null, "payment_id" text not null, "previous_status" text null, "new_status" text not null, "actor" text check ("actor" in ('admin', 'system', 'customer')) not null default 'system', "actor_id" text null, "reason" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "qris_payment_history_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_qris_payment_history_payment_id" ON "qris_payment_history" ("payment_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_qris_payment_history_deleted_at" ON "qris_payment_history" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "qris_settings" ("id" text not null, "payment_timeout_minutes" integer not null default 30, "default_qris_payload" text not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "qris_settings_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_qris_settings_deleted_at" ON "qris_settings" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "qris_payment" cascade;`);

    this.addSql(`drop table if exists "qris_payment_history" cascade;`);

    this.addSql(`drop table if exists "qris_settings" cascade;`);
  }

}
