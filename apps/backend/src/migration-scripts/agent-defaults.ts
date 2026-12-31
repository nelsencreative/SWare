import type { ExecArgs } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import AgentModuleService, { AGENT_MODULE } from "../modules/agent/service"

const SKILLS = [
  {
    name: "review",
    title: "Review Produk",
    description:
      "Checklist review kualitas data produk: kategori, opsi, varian, harga, stok, deskripsi, dan gambar.",
    content: `# REVIEW.md - Panduan Review Produk

Gunakan skill ini saat admin meminta review produk, kualitas katalog, atau audit data produk.

## Checklist wajib
1. Kategori produk sudah terisi dan sesuai.
2. Opsi produk lengkap (judul opsi dan semua nilai opsi).
3. Setiap varian memiliki judul, SKU, dan harga yang wajar.
4. Harga IDR tersedia untuk region Indonesia.
5. Stok varian cukup; tandai varian dengan stok 0 atau menipis.
6. Deskripsi produk jelas dan tidak kosong.
7. Thumbnail/gambar produk tersedia (jika ada di data).

## Format jawaban
- Mulai dengan ringkasan kondisi produk.
- Tampilkan daftar masalah dengan bullet dan tingkat keparahan (Kritis/Waspada/Info).
- Akhiri dengan rekomendasi tindakan konkret.
- Sertakan quick action ke halaman Products bila relevan.`,
  },
  {
    name: "analytics",
    title: "Analisis Penjualan",
    description:
      "Panduan membaca metrik pendapatan, order, produk terlaris, customer aktif, dan stok.",
    content: `# ANALYTICS.md - Panduan Analisis Penjualan

Gunakan skill ini saat admin bertanya tentang pendapatan, order, produk terlaris, customer, atau performa toko.

## Cara membaca data
- Pendapatan dihitung dari pembayaran QRIS berstatus CONFIRMED atau COMPLETED.
- Gunakan angka dari snapshot analytics; jangan mengarang angka.
- Bandingkan tren mingguan, bulanan, dan tahunan bila relevan.
- Produk terlaris diurutkan berdasarkan jumlah quantity terjual.

## Format jawaban
- Sebutkan angka kunci terlebih dahulu.
- Jelaskan tren singkat (naik/turun/flat) berdasarkan data.
- Berikan maksimal 3 rekomendasi bisnis praktis.
- Sertakan quick action ke halaman terkait (Overview/Orders/Products).`,
  },
  {
    name: "support",
    title: "Customer Support",
    description:
      "Panduan menangani customer: testimoni rating rendah, laporan Need Help, dan order bermasalah.",
    content: `# SUPPORT.md - Panduan Customer Support

Gunakan skill ini saat admin meminta bantuan menangani customer, testimoni, keluhan, atau laporan Need Help.

## Prioritas
- Rating 1-2: Kritis, segera balas dan minta maaf.
- Rating 3-4: Waspada, ucapkan terima kasih dan tanyakan masukan.
- Laporan Need Help berstatus pending: Waspada, tinjau lalu ubah status.
- Customer yang belum dibalas testimoni admin: tampilkan daftarnya.

## Format jawaban
- Identifikasi customer dan order terkait dengan jelas.
- Berikan draft balasan yang sopan dan singkat.
- Rekomendasikan langkah lanjutan (balas testimoni, ubah status report).
- Sertakan quick action ke Testimoni/Report/Orders.`,
  },
]

export default async function seedAgentDefaults({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const agentService = container.resolve<AgentModuleService>(AGENT_MODULE)

  await agentService.getSettings()

  const existing = await agentService.listSkillsOrdered()
  const existingNames = new Set(existing.map((skill) => skill.name.toLowerCase()))
  let created = 0

  for (const skill of SKILLS) {
    if (existingNames.has(skill.name.toLowerCase())) continue
    await agentService.createAgentSkills({
      name: skill.name,
      title: skill.title,
      description: skill.description,
      content: skill.content,
      sort_order: existing.length + created,
      is_active: true,
    } as never)
    created += 1
  }

  logger.info(
    `Agent defaults ready (${created} skills created, ${existing.length} existing).`
  )
}
