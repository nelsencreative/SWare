import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261225043948 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "cloud_file_product_option" drop constraint if exists "cloud_file_product_option_cloud_file_id_option_value_id_unique";`);
    this.addSql(`create table if not exists "cloud_file_product_option" ("id" text not null, "cloud_file_id" text not null, "product_id" text not null, "option_id" text not null, "option_value_id" text not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "cloud_file_product_option_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_cloud_file_product_option_deleted_at" ON "cloud_file_product_option" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_cloud_file_product_option_cloud_file_id_option_value_id_unique" ON "cloud_file_product_option" ("cloud_file_id", "option_value_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_cloud_file_product_option_cloud_file_id_product_id" ON "cloud_file_product_option" ("cloud_file_id", "product_id") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "cloud_file_product_option" cascade;`);
  }

}
