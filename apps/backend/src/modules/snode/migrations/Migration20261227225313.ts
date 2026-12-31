import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261227225313 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "snode_server" drop constraint if exists "snode_server_snode_server_id_unique";`);
    this.addSql(`alter table if exists "snode_preset" drop constraint if exists "snode_preset_name_unique";`);
    this.addSql(`create table if not exists "snode_preset" ("id" text not null, "name" text not null, "description" text null, "memory" integer not null, "cpu" integer not null, "disk" integer not null, "swap" integer not null default 0, "io" integer not null default 500, "threads" text null, "allocation_limit" integer not null default 1, "backup_limit" integer not null default 0, "database_limit" integer not null default 0, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "snode_preset_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_snode_preset_name_unique" ON "snode_preset" ("name") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_snode_preset_deleted_at" ON "snode_preset" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "snode_server" ("id" text not null, "snode_server_id" integer not null, "name" text not null, "owner_id" integer null, "owner_name" text null, "owner_email" text null, "node_id" integer null, "node_name" text null, "preset_id" text null, "preset_name" text null, "expires_at" timestamptz null, "expiry_days" integer null, "expired_suspended_at" timestamptz null, "created_by" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "snode_server_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_snode_server_snode_server_id_unique" ON "snode_server" ("snode_server_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_snode_server_deleted_at" ON "snode_server" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "snode_preset" cascade;`);

    this.addSql(`drop table if exists "snode_server" cascade;`);
  }

}
