import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261225073533 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "hub_project" drop constraint if exists "hub_project_slug_unique";`);
    this.addSql(`create table if not exists "hub_project" ("id" text not null, "name" text not null, "slug" text not null, "tagline" text not null, "description" text not null, "status" text not null, "platform" text null, "release_label" text null, "release_date" timestamptz null, "link_url" text null, "link_name" text null, "features" jsonb null, "sort_order" integer not null default 0, "is_active" boolean not null default true, "icon_storage_key" text null, "icon_file_name" text null, "icon_mime_type" text null, "archived_at" timestamptz null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "hub_project_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_hub_project_slug_unique" ON "hub_project" ("slug") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_hub_project_deleted_at" ON "hub_project" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "hub_project_image" ("id" text not null, "project_id" text not null, "storage_key" text not null, "file_name" text not null, "mime_type" text not null, "size" integer not null, "sort_order" integer not null default 0, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "hub_project_image_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_hub_project_image_project_id" ON "hub_project_image" ("project_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_hub_project_image_deleted_at" ON "hub_project_image" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "hub_project" cascade;`);

    this.addSql(`drop table if exists "hub_project_image" cascade;`);
  }

}
