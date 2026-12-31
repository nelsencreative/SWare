# n8n Workflow - SWare Smart Monitoring + Telegram Admin Agent

File `sware-smart-monitoring-workflow.json` berisi satu workflow (`SWare Smart Monitoring`, remote ID `oTGX0I53tQPY12b7`) dengan **satu webhook masuk** dan **satu router** yang memisahkan tiga jalur logis:

```text
POST /webhook/sware
        │
   Classify Request  (Code: deteksi kind + validasi secret)
        │
   Telegram Request? ── true ──► 01 Telegram Admin Agent (langsung, tanpa header token)
        │ false
   Monitoring Request? ─ true ──► 02 Smart Monitoring
        │ false
   Sync Request? ─────── true ──► 03 Dashboard Snapshot Sync
        │ false
   Ignore Unauthorized (secret salah / payload tidak dikenal)
```

Klasifikasi berdasarkan payload + header:

| Jalur | Penanda | Secret |
| --- | --- | --- |
| Telegram | ada `update_id` atau `message.chat` | `X-Telegram-Bot-Api-Secret-Token` |
| Monitoring | `source: "monitoring"` / ada `event` atau `severity` | `X-SWare-Secret` |
| Sync | `source: "sync"` / ada `product_summary` | `X-SWare-Secret` |

Webhook memakai `responseMode: "onReceived"` sehingga selalu membalas 200 cepat; semua pemrosesan berjalan setelahnya. Jalur Telegram, Monitoring, dan Sync punya area node sendiri (dipisah sticky note berwarna) dan tidak saling berebut.

**Jalur 01 - Telegram Admin Agent:** `Parse Telegram Command` → `Admin Authorized?` → (`Product Command?` → `Build Product Reply` | `AI Command?` → `Build AI Request` → `SWare AI Chat` → `Format AI Reply` | `Build Help Reply` | `Build Denied Reply`) → `Telegram Send Agent Reply`.

**Jalur 02 - Smart Monitoring:** `Build Monitoring Message` → `Telegram Send Monitoring`.

**Jalur 03 - Dashboard Snapshot Sync:** `Save Dashboard Snapshot`.

## Setup Bot di BotFather

1. Buka Telegram, chat `@BotFather`, kirim `/newbot`.
2. Isi nama bot (mis. `SWare Admin Agent`) dan username yang berakhiran `bot` (mis. `sware_admin_agent_bot`).
3. Copy token bot dari BotFather. Token ini dipakai di node HTTP Telegram (`Telegram Send Monitoring` dan `Telegram Send Agent Reply`) pada workflow remote; file repo memakai placeholder `$env.TELEGRAM_BOT_TOKEN`.
4. Opsional, atur profil dan menu command lewat BotFather:
   - `/setdescription` — jelaskan bahwa bot ini internal admin SWare.
   - `/setuserpic` — pasang foto bot.
   - `/setcommands` — tempel daftar:
     ```text
     ask - Tanya data dashboard SWare
     plan - Susun rencana toko ke depan
     product - Data produk, ON/OFF, dan top 3 terlaris
     help - Bantuan command
     ```
5. Dari akun admin yang berhak, kirim pesan apa saja ke bot (mis. `/start`) supaya bot boleh membalas chat tersebut. `telegram_chat_id` di Admin > Automation harus sama dengan chat ID admin (default `6967537825`). Bot hanya melayani chat ID tersebut.
6. Jangan mendaftarkan webhook manual lewat BotFather. Setelah workflow aktif, daftarkan webhook bot ke:
   ```text
   https://<host-n8n>/webhook/sware
   ```
   dengan `secret_token` yang sama dengan nilai `TELEGRAM_WEBHOOK_SECRET` (di production: `https://n8n.nelsencreative.com/webhook/sware`).

## Command Telegram

| Command | Fungsi |
| --- | --- |
| `/ask <pertanyaan>` | Tanya data dashboard: produk, stok, pendapatan, order, customer, QRIS, testimoni, laporan Need Help, Cloud Storage, SWare Hub, dll. |
| `/plan [fokus]` | Susun laporan rencana ke depan (kondisi, prioritas, rencana 0–7/8–30/31–90 hari, target, risiko). |
| `/product` | Total produk, daftar produk ON/OFF, dan top 3 produk terlaris dari Overview. |
| `/help` / `/start` | Bantuan command. |
| Teks biasa | Diproses seperti `/ask`. |

Command juga menerima bentuk `/ask@bot_username isi pertanyaan` dan `/product@bot_username`. Admin ditolak bila chat ID tidak cocok.

## Konfigurasi Environment (file repo)

File JSON di repo memakai placeholder berikut agar token/secret tidak tersimpan di git:

- `TELEGRAM_BOT_TOKEN` — token bot BotFather.
- `TELEGRAM_WEBHOOK_SECRET` — secret token webhook Telegram (dikirim Telegram di header `X-Telegram-Bot-Api-Secret-Token`).
- `SWARE_N8N_SYNC_SECRET` — secret header `X-SWare-Secret` untuk sync snapshot; samakan dengan `n8n_webhook_secret` di backend.
- `SWARE_AGENT_API_KEY` — API key OpenAI-compatible yang sama dengan Agent Overview.

Workflow remote di `n8n.nelsencreative.com` saat ini sudah berisi nilai asli yang diinjeksi saat deploy. Jika import ulang dari repo, isi keempat nilai tersebut di node terkait:

- `Telegram Send Monitoring` dan `Telegram Send Agent Reply` — URL `https://api.telegram.org/bot<token>/sendMessage`.
- `Classify Request` — ganti placeholder `__TELEGRAM_WEBHOOK_SECRET__` dan `__SWARE_N8N_SYNC_SECRET__` dengan nilai asli (sudah dalam tanda kutip string).
- `Build Monitoring Message` — ganti placeholder `__SWARE_TELEGRAM_CHAT_ID__`.
- `SWare AI Chat` — header `Authorization: Bearer <api-key>`.

Jangan menaruh token/secret asli di file repo.

## Sync Snapshot Dashboard

Agent Telegram membaca data dari snapshot di workflow static data (`dashboard`), bukan langsung ke database:

- Backend job `telegram-snapshot-sync` (`apps/backend/src/jobs/telegram-snapshot-sync.ts`) mengirim snapshot tiap 5 menit.
- Manual: `POST /admin/agent/telegram/sync` dengan admin auth.
- URL sync diambil dari `n8n_webhook_url` dan otomatis memakai path `/webhook/sware`; bisa dioverride lewat env `SWARE_N8N_SYNC_URL`.
- Snapshot berisi: settings Agent (tanpa API key), `ai_endpoint`, `ai_model`, `system_instructions`, daftar halaman admin, skills aktif, `product_summary` (total, ON/OFF, daftar produk, top 3, `report_text`), dan data dashboard lengkap (analytics, products, customers, orders, qris_payments, testimonials, help_reports, cloud_files, hub_projects).
- Konsekuensi: jawaban Telegram bisa tertinggal hingga ±5 menit dari database. Jalankan sync manual setelah perubahan data penting.

## AI Agent

- `/ask` dan `/plan` memakai endpoint, model, API key, dan system instructions yang sama dengan Agent Chat di Overview.
- Base URL + model dibaca dari snapshot (`ai_endpoint`, `ai_model`), sehingga perubahan di Automation ikut terbawa setelah sync.
- API key diinjeksi di header `SWare AI Chat`; jika API key diubah di Automation, update juga header node remote (atau deploy ulang).
- `/product` tidak memanggil AI; jawabannya disusun deterministik dari snapshot oleh backend, jadi angkanya konsisten dengan Overview.
- Balasan panjang dipecah per ±3900 karakter. Baris `ACTIONS: [...]` dari AI diubah menjadi tombol inline Telegram; base URL tombol memakai `SWARE_ADMIN_URL` (fallback lokal `http://lvh.me:9000`). Untuk tombol yang bisa dibuka dari HP, set `SWARE_ADMIN_URL` ke URL publik dashboard admin dan sync ulang.

## Deploy / Verifikasi Cepat

```bash
# Sync snapshot manual (butuh token admin)
curl -X POST http://localhost:9000/admin/agent/telegram/sync -H "Authorization: Bearer <admin-token>"

# Cek webhook Telegram di Bot API (jangan print token)
# getWebhookInfo -> url harus https://<host>/webhook/sware
```

Aktivasi workflow: import JSON (atau update via n8n API), aktifkan, lalu set webhook Telegram. Workflow remote sudah aktif dan sudah diuji untuk `/product`, `/ask`, `/plan`, `/help`, dan teks biasa.
