import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261224204618 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "qris_payment" add column if not exists "admin_note" text null;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table if exists "qris_payment" drop column if exists "admin_note";`);
  }

}
