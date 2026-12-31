import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261225223400 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "testimonial" drop constraint if exists "testimonial_order_id_unique";`);
    this.addSql(`create table if not exists "help_report" ("id" text not null, "customer_id" text null, "order_id" text null, "customer_name" text not null, "message" text not null, "source" text null, "status" text check ("status" in ('pending', 'confirmed', 'completed')) not null default 'pending', "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "help_report_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_help_report_deleted_at" ON "help_report" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "testimonial" ("id" text not null, "order_id" text not null, "customer_id" text null, "customer_name" text not null, "rating" integer not null, "message" text not null, "admin_reply" text null, "admin_reply_by" text null, "admin_reply_at" timestamptz null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "testimonial_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_testimonial_order_id_unique" ON "testimonial" ("order_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_testimonial_deleted_at" ON "testimonial" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "help_report" cascade;`);

    this.addSql(`drop table if exists "testimonial" cascade;`);
  }

}
