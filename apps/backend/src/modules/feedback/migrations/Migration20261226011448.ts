import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261226011448 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table if not exists "quick_reply" ("id" text not null, "kind" text not null, "title" text not null, "content" text not null, "sort_order" integer not null default 0, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "quick_reply_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_quick_reply_kind" ON "quick_reply" ("kind") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_quick_reply_deleted_at" ON "quick_reply" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "quick_reply" cascade;`);
  }

}
