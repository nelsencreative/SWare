export type AdminPathInfo = {
  label: string
  path: string
  description: string
}

export const ADMIN_PATHS: AdminPathInfo[] = [
  {
    label: "Overview",
    path: "/app/overview",
    description: "Dashboard utama: pendapatan, metrik toko, AI chat, dan Smart Monitoring.",
  },
  {
    label: "Products",
    path: "/app/products",
    description: "Daftar produk, kategori, opsi, varian, harga, dan stok. Detail produk: /app/products/:id.",
  },
  {
    label: "Categories",
    path: "/app/categories",
    description: "Kategori produk.",
  },
  {
    label: "Collections",
    path: "/app/collections",
    description: "Koleksi produk.",
  },
  {
    label: "Orders",
    path: "/app/orders",
    description: "Daftar order dan detail order (termasuk widget QRIS, catatan customer, dan testimoni). Detail: /app/orders/:id.",
  },
  {
    label: "Customers",
    path: "/app/customers",
    description: "Daftar customer dan detail customer (/app/customers/:id).",
  },
  {
    label: "Testimoni",
    path: "/app/testimoni",
    description: "Daftar testimoni customer, balasan admin, dan Quick Replies template.",
  },
  {
    label: "Report",
    path: "/app/reports",
    description: "Laporan Need Help dari customer beserta status pending/confirmed/completed.",
  },
  {
    label: "Cloud Storage",
    path: "/app/cloud-storage",
    description: "File digital, produk/opsi eligible, customer diblokir, dan riwayat aktivitas.",
  },
  {
    label: "SWare Hub",
    path: "/app/hub",
    description: "Manajemen projek SWare Hub.",
  },
  {
    label: "QRIS Settings",
    path: "/app/settings/qris",
    description: "Konfigurasi payload QRIS dan timeout pembayaran.",
  },
  {
    label: "Automation",
    path: "/app/automation",
    description: "Konfigurasi AI Agent (API key, base URL, model, instruksi), Skills markdown, dan Smart Monitoring/n8n.",
  },
  {
    label: "Inventory",
    path: "/app/inventory",
    description: "Stok inventory item dan lokasi.",
  },
  {
    label: "Orders (QRIS pending)",
    path: "/app/orders?status=pending",
    description: "Order yang masih pending.",
  },
]

export const ADMIN_PATH_PROMPT = ADMIN_PATHS.map(
  (entry) => `- ${entry.label}: ${entry.path} (${entry.description})`
).join("\n")
