import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261225001738 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "cloud_file_product" drop constraint if exists "cloud_file_product_cloud_file_id_product_id_unique";`);
    this.addSql(`alter table if exists "cloud_file_blocked_customer" drop constraint if exists "cloud_file_blocked_customer_cloud_file_id_customer_id_unique";`);
    this.addSql(`create table if not exists "cloud_file" ("id" text not null, "name" text not null, "name_file" text not null, "version" text not null, "size" integer not null, "format" text not null, "mime_type" text not null, "storage_key" text not null, "upload_at" timestamptz not null, "is_active" boolean not null default true, "archived_at" timestamptz null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "cloud_file_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_cloud_file_deleted_at" ON "cloud_file" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "cloud_file_blocked_customer" ("id" text not null, "cloud_file_id" text not null, "customer_id" text not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "cloud_file_blocked_customer_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_cloud_file_blocked_customer_deleted_at" ON "cloud_file_blocked_customer" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_cloud_file_blocked_customer_cloud_file_id_customer_id_unique" ON "cloud_file_blocked_customer" ("cloud_file_id", "customer_id") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "cloud_file_history" ("id" text not null, "file_id" text not null, "action" text not null, "actor_id" text null, "actor_name" text null, "before" jsonb null, "after" jsonb null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "cloud_file_history_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_cloud_file_history_file_id" ON "cloud_file_history" ("file_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_cloud_file_history_deleted_at" ON "cloud_file_history" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "cloud_file_product" ("id" text not null, "cloud_file_id" text not null, "product_id" text not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "cloud_file_product_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_cloud_file_product_deleted_at" ON "cloud_file_product" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_cloud_file_product_cloud_file_id_product_id_unique" ON "cloud_file_product" ("cloud_file_id", "product_id") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "cloud_file" cascade;`);

    this.addSql(`drop table if exists "cloud_file_blocked_customer" cascade;`);

    this.addSql(`drop table if exists "cloud_file_history" cascade;`);

    this.addSql(`drop table if exists "cloud_file_product" cascade;`);
  }

}
