import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { HUB_MODULE } from "../modules/hub/service"
import type HubModuleService from "../modules/hub/service"

type SeedProject = {
  name: string
  slug: string
  tagline: string
  description: string
  status: string
  platform: string
  release_label?: string
  link_name: string
  features: string[]
  sort_order: number
}

const PROJECTS: SeedProject[] = [
  {
    name: "SKey",
    slug: "skey",
    tagline: "API Gateway & API Key untuk layanan AI.",
    description:
      "SKey adalah platform API Gateway (API Key - AI) yang dikembangkan dari New-API. SKey menyediakan akses terpusat ke berbagai layanan AI dengan kredit gratis harian hingga $2 setiap hari, plus kredit gratis $5 untuk pengguna baru.",
    status: "Live",
    platform: "Web / API",
    link_name: "SKey",
    features: [
      "Fork New-API dengan penyesuaian SWare",
      "Free credit harian hingga $2",
      "Free credit $5 untuk pengguna baru",
      "API Gateway terpusat untuk layanan AI",
    ],
    sort_order: 1,
  },
  {
    name: "SLand",
    slug: "sland",
    tagline: "Dynamic Island untuk Android dengan fitur baru.",
    description:
      "SLand adalah aplikasi Android bergaya Dynamic Island yang dibangun ulang dari tepi-android. Selain tampilan Dynamic Island, SLand hadir dengan fitur baru seperti alarm, notifikasi yang di-pin, landscape mode, Asisten AI, dan masih banyak lagi.",
    status: "Live",
    platform: "Android",
    link_name: "SLand",
    features: [
      "Dynamic Island di Android",
      "Alarm dan notifikasi pinned",
      "Landscape mode",
      "Asisten AI",
    ],
    sort_order: 2,
  },
  {
    name: "SNode",
    slug: "snode",
    tagline: "Panel hosting untuk bot WhatsApp, Discord, Telegram, dan lainnya.",
    description:
      "SNode adalah panel hosting untuk menjalankan bot WhatsApp, Discord, Telegram, dan layanan sejenis. Dibangun ulang dari Pelican dengan desain antarmuka baru serta sejumlah fitur tambahan untuk memudahkan pengelolaan bot.",
    status: "Live",
    platform: "Web Panel",
    link_name: "SNode",
    features: [
      "Hosting bot WhatsApp, Discord, Telegram",
      "Redesign antarmuka dari Pelican",
      "Fitur tambahan untuk manajemen bot",
    ],
    sort_order: 3,
  },
  {
    name: "SGent",
    slug: "sgent",
    tagline: "Agen AI untuk perangkat Android.",
    description:
      "SGent adalah aplikasi Android yang berfungsi sebagai agen AI di perangkat Anda. SGent mendukung kontrol perangkat, tmux (terminal), coding (eksekusi, menulis, membaca, dan lainnya), web search, custom API key, generate video/foto, membaca dan membuat PDF, integrasi, tools, skills, plugin, dan banyak lagi. SGent masih dalam tahap pengembangan dan dijadwalkan hadir pada awal tahun 2027.",
    status: "In Development",
    platform: "Android",
    release_label: "Segera hadir awal 2027",
    link_name: "SGent",
    features: [
      "Akses kontrol perangkat",
      "tmux dan terminal",
      "Coding: execute, write, read, dan lainnya",
      "Web search dan custom API key",
      "Generate video dan foto",
      "Baca dan buat PDF",
      "Integrasi, tools, skills, dan plugin",
    ],
    sort_order: 4,
  },
  {
    name: "SBot",
    slug: "sbot",
    tagline: "Bot WhatsApp yang dikembangkan langsung oleh Nelsen Creative.",
    description:
      "SBot adalah bot WhatsApp yang dikembangkan langsung oleh Nelsen Creative. Fiturnya mencakup downloader media dari browser dan media sosial, generate image, webhook ke n8n, integrations, membuat sticker, schedule, to-do-list, invoice, payment, group security, automation, dan masih banyak lagi.",
    status: "Live",
    platform: "WhatsApp",
    link_name: "SBot",
    features: [
      "Downloader media browser dan media sosial",
      "Generate image dan membuat sticker",
      "Webhook ke n8n dan integrations",
      "Schedule, to-do-list, invoice, dan payment",
      "Group security dan automation",
    ],
    sort_order: 5,
  },
  {
    name: "SLyst",
    slug: "slyst",
    tagline: "Music player untuk Windows, Linux, dan macOS.",
    description:
      "SLyst adalah aplikasi music player untuk Windows, Linux, dan macOS yang dikembangkan dari YesPlayMusic karya qier222. UI design disesuaikan dan beberapa fitur baru ditambahkan. SLyst masih dalam tahap pengembangan tanpa estimasi waktu yang jelas.",
    status: "In Development",
    platform: "Windows / Linux / macOS",
    release_label: "Dalam pengembangan",
    link_name: "SLyst",
    features: [
      "Fork YesPlayMusic by qier222",
      "UI design disesuaikan",
      "Fitur tambahan (dalam pengembangan)",
    ],
    sort_order: 6,
  },
  {
    name: "SWallet",
    slug: "swallet",
    tagline: "Pencatat keuangan pribadi yang tersimpan lokal di perangkat.",
    description:
      "SWallet adalah aplikasi Android pencatat keuangan pribadi. Semua data disimpan pada perangkat itu sendiri (lokal) tanpa koneksi cloud (zero cloud). SWallet masih dalam tahap pengembangan.",
    status: "In Development",
    platform: "Android",
    release_label: "Dalam pengembangan",
    link_name: "SWallet",
    features: [
      "Pencatat keuangan pribadi",
      "Semua data tersimpan lokal di perangkat",
      "Tanpa cloud (zero cloud)",
    ],
    sort_order: 7,
  },
  {
    name: "SDeck",
    slug: "sdeck",
    tagline: "Konektor Android ke server RDP Windows dan Linux.",
    description:
      "SDeck adalah aplikasi Android penghubung ke server RDP (Windows/Linux) yang dikembangkan dari FreeRDP dengan UI dan fitur yang disesuaikan. SDeck menambahkan custom shortcut, dock, auto ping, quick action pada panel Android, save credential, serta akses perangkat seperti mic, clipboard, speaker, lokasi, hingga share storage.",
    status: "Live",
    platform: "Android",
    link_name: "SDeck",
    features: [
      "Koneksi RDP ke Windows dan Linux",
      "Custom shortcut, dock, dan auto ping",
      "Quick action pada panel Android",
      "Save credential",
      "Akses mic, clipboard, speaker, lokasi, dan share storage",
    ],
    sort_order: 8,
  },
]

export default async function seedHubProjects({
  container,
}: {
  container: MedusaContainer
}) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const hubService = container.resolve<HubModuleService>(HUB_MODULE)

  const existing = await hubService.listActiveProjects()
  const existingSlugs = new Set(existing.map((project) => project.slug))

  let created = 0
  for (const project of PROJECTS) {
    if (existingSlugs.has(project.slug)) continue
    await hubService.createProject(
      {
        name: project.name,
        slug: project.slug,
        tagline: project.tagline,
        description: project.description,
        status: project.status,
        platform: project.platform,
        release_label: project.release_label ?? null,
        release_date: null,
        link_url: null,
        link_name: project.link_name,
        features: project.features,
        sort_order: project.sort_order,
        is_active: true,
      },
      []
    )
    created += 1
  }

  logger.info(
    `SWare Hub projects ready (${created} created, ${existing.length} existing).`
  )
}
