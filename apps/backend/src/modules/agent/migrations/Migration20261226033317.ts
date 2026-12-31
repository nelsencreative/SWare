import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261226033317 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "agent_skill" drop constraint if exists "agent_skill_name_unique";`);
    this.addSql(`create table if not exists "agent_message" ("id" text not null, "session_id" text not null, "role" text check ("role" in ('user', 'assistant')) not null, "content" text not null, "skills" jsonb null, "actions" jsonb null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "agent_message_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_agent_message_session_id" ON "agent_message" ("session_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_agent_message_deleted_at" ON "agent_message" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "agent_session" ("id" text not null, "title" text not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "agent_session_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_agent_session_deleted_at" ON "agent_session" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "agent_settings" ("id" text not null, "openai_api_key" text null, "base_url" text null, "model" text null, "system_instructions" text null, "monitoring_enabled" boolean not null default true, "n8n_webhook_url" text null, "n8n_webhook_secret" text null, "telegram_chat_id" text null, "monitor_low_stock" boolean not null default true, "low_stock_threshold" integer not null default 5, "monitor_low_rating" boolean not null default true, "low_rating_max" integer not null default 4, "monitor_help_reports" boolean not null default true, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "agent_settings_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_agent_settings_deleted_at" ON "agent_settings" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "agent_skill" ("id" text not null, "name" text not null, "title" text not null, "description" text null, "content" text not null, "sort_order" integer not null default 0, "is_active" boolean not null default true, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "agent_skill_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_agent_skill_name_unique" ON "agent_skill" ("name") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_agent_skill_deleted_at" ON "agent_skill" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "monitoring_report" ("id" text not null, "event_type" text not null, "severity" text check ("severity" in ('critical', 'warning', 'info')) not null default 'info', "title" text not null, "message" text not null, "payload" jsonb null, "source" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "monitoring_report_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_monitoring_report_event_type" ON "monitoring_report" ("event_type") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_monitoring_report_deleted_at" ON "monitoring_report" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "agent_message" cascade;`);

    this.addSql(`drop table if exists "agent_session" cascade;`);

    this.addSql(`drop table if exists "agent_settings" cascade;`);

    this.addSql(`drop table if exists "agent_skill" cascade;`);

    this.addSql(`drop table if exists "monitoring_report" cascade;`);
  }

}
