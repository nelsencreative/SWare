import type { MedusaContainer } from "@medusajs/framework/types"
import { MedusaError } from "@medusajs/framework/utils"
import AgentModuleService, {
  AGENT_MODULE,
  type AgentSettingsRecord,
  type AgentSkillRecord,
} from "../service"
import {
  createAgentMessageWorkflow,
} from "../../../workflows/agent/agent-workflows"
import { ADMIN_PATH_PROMPT } from "./admin-paths"
import { buildAdminDatabaseContext } from "./context"
import { callOpenAICompatible, type OpenAIChatMessage } from "./openai"
import { serializeAgentMessage } from "./serialize"

export type AgentQuickAction = {
  label: string
  path: string
}

const MAX_MESSAGE_LENGTH = 4000
const MAX_HISTORY_MESSAGES = 30

const escapeRegExp = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

export const extractSelectedSkills = (
  content: string,
  skills: AgentSkillRecord[]
): AgentSkillRecord[] => {
  const selected: AgentSkillRecord[] = []
  for (const skill of skills) {
    if (!skill.is_active) continue
    const filePattern = new RegExp(
      `(^|[^A-Za-z0-9_-])${escapeRegExp(skill.name)}\\.md(?=$|[^A-Za-z0-9_-])`,
      "i"
    )
    if (filePattern.test(content)) {
      selected.push(skill)
    }
  }
  return selected
}

const sanitizePath = (value: unknown): string | null => {
  if (typeof value !== "string") return null
  const path = value.trim()
  if (!path.startsWith("/app")) return null
  if (!/^\/app[A-Za-z0-9/_\-?=&.]*$/.test(path)) return null
  return path
}

const sanitizeActions = (value: unknown): AgentQuickAction[] => {
  if (!Array.isArray(value)) return []
  const actions: AgentQuickAction[] = []
  const seen = new Set<string>()
  for (const item of value) {
    if (!item || typeof item !== "object") continue
    const record = item as Record<string, unknown>
    const label = String(record.label ?? "").trim().slice(0, 40)
    const path = sanitizePath(record.path)
    if (!label || !path || seen.has(path)) continue
    seen.add(path)
    actions.push({ label, path })
    if (actions.length >= 4) break
  }
  return actions
}

const fallbackActions = (content: string): AgentQuickAction[] => {
  const normalized = content.toLowerCase()
  const rules: Array<{ pattern: RegExp; action: AgentQuickAction }> = [
    {
      pattern: /(produk|product|stok|stock|varian|variant|kategori|category|opsi|option)/,
      action: { label: "Products", path: "/app/products" },
    },
    {
      pattern: /(order|pesanan|pembayaran|qris|transaksi)/,
      action: { label: "Orders", path: "/app/orders" },
    },
    {
      pattern: /(customer|pelanggan)/,
      action: { label: "Customers", path: "/app/customers" },
    },
    {
      pattern: /(testimoni|ulasan|review)/,
      action: { label: "Testimoni", path: "/app/testimoni" },
    },
    {
      pattern: /(need help|laporan|report|bantuan|kendala)/,
      action: { label: "Report", path: "/app/reports" },
    },
    {
      pattern: /(cloud storage|cloud|file|download)/,
      action: { label: "Cloud Storage", path: "/app/cloud-storage" },
    },
    {
      pattern: /(sware hub|hub project|projek hub)/,
      action: { label: "SWare Hub", path: "/app/hub" },
    },
  ]

  const actions: AgentQuickAction[] = []
  for (const rule of rules) {
    if (rule.pattern.test(normalized)) {
      actions.push(rule.action)
      if (actions.length >= 3) break
    }
  }
  return actions
}

export const parseAssistantResponse = (
  raw: string
): { content: string; actions: AgentQuickAction[] } => {
  let content = raw.trim()
  let actions: AgentQuickAction[] = []

  const markerIndex = content.lastIndexOf("ACTIONS:")
  if (markerIndex >= 0) {
    const tail = content.slice(markerIndex)
    const match = tail.match(/ACTIONS:\s*(\[[\s\S]*\])/i)
    if (match) {
      try {
        actions = sanitizeActions(JSON.parse(match[1]))
      } catch {
        actions = []
      }
      content = content.slice(0, markerIndex).trimEnd()
    }
  }

  if (!actions.length) {
    actions = fallbackActions(content)
  }

  return { content, actions }
}

const buildSystemPrompt = (
  settings: AgentSettingsRecord,
  databaseJson: string,
  selectedSkills: AgentSkillRecord[]
) => {
  const instructions =
    (settings.system_instructions ?? "").trim() ||
    "Anda adalah SWare Admin Copilot."

  const skillsBlock = selectedSkills.length
    ? selectedSkills
        .map(
          (skill) =>
            `### ${skill.name.toUpperCase()}.md — ${skill.title}\n${skill.content}`
        )
        .join("\n\n")
    : "(Tidak ada skill yang dipilih untuk pesan ini.)"

  const databaseBlock =
    databaseJson.length > 140000
      ? `${databaseJson.slice(0, 140000)}\n...[snapshot dipotong karena terlalu panjang]`
      : databaseJson

  return `${instructions}

## Peran dan Batas
Anda adalah asisten admin internal SWare. Anda boleh membaca snapshot database yang diberikan untuk menjawab pertanyaan tentang produk, kategori, opsi, stok, customer, order, pembayaran QRIS, testimoni, laporan Need Help, Cloud Storage, SWare Hub, dan konfigurasi automation.
- Jawab ringkas dan langsung ke inti, dalam Bahasa Indonesia.
- Jangan mengarang data. Jika data tidak ada di snapshot, katakan tidak tersedia.
- Jangan pernah menampilkan API key, secret, atau kredensial.
- Jangan mengubah data; Anda hanya memberi analisis, ringkasan, dan rekomendasi.

## Halaman Admin yang Tersedia
${ADMIN_PATH_PROMPT}

## Quick Actions
Jika jawaban berkaitan dengan halaman admin di atas, tambahkan di baris paling akhir:
ACTIONS: [{"label":"Products","path":"/app/products"}]
Gunakan hanya path dari daftar halaman admin (atau detail /app/products/:id, /app/orders/:id, /app/customers/:id jika ada ID di data). Maksimal 4 aksi. Jangan menaruh ACTIONS di tengah jawaban.

## Skills Aktif untuk Pesan Ini
${skillsBlock}

## Snapshot Database (JSON)
${databaseBlock}`
}

export const runAgentChat = async (
  container: MedusaContainer,
  sessionId: string,
  rawContent: string
) => {
  const agentService = container.resolve<AgentModuleService>(AGENT_MODULE)
  const content = rawContent.trim()

  if (!content) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Pesan tidak boleh kosong."
    )
  }
  if (content.length > MAX_MESSAGE_LENGTH) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      `Pesan maksimal ${MAX_MESSAGE_LENGTH} karakter.`
    )
  }

  let session
  try {
    session = await agentService.retrieveAgentSession(sessionId)
  } catch {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      "Sesi obrolan tidak ditemukan."
    )
  }
  if (!session) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      "Sesi obrolan tidak ditemukan."
    )
  }

  const [settings, skills, history, context] = await Promise.all([
    agentService.getSettings(),
    agentService.listSkillsOrdered(),
    agentService.listMessagesBySession(sessionId),
    buildAdminDatabaseContext(container),
  ])

  const selectedSkills = extractSelectedSkills(content, skills)
  const skillFiles = selectedSkills.map(
    (skill) => `${skill.name.toUpperCase()}.md`
  )

  const historyMessages: OpenAIChatMessage[] = history
    .slice(-MAX_HISTORY_MESSAGES)
    .map((message) => ({
      role: message.role,
      content: message.content,
    }))

  const messages: OpenAIChatMessage[] = [
    {
      role: "system",
      content: buildSystemPrompt(settings, context.json, selectedSkills),
    },
    ...historyMessages,
    { role: "user", content },
  ]

  const rawReply = await callOpenAICompatible(settings, messages, {
    temperature: 0.25,
    maxTokens: 1400,
    timeoutMs: 45000,
  })
  const parsed = parseAssistantResponse(rawReply)

  const { result: userResult } = await createAgentMessageWorkflow(container).run({
    input: {
      session_id: sessionId,
      role: "user",
      content,
      skills: skillFiles,
      actions: [],
    },
  })

  const { result: assistantResult } = await createAgentMessageWorkflow(
    container
  ).run({
    input: {
      session_id: sessionId,
      role: "assistant",
      content: parsed.content,
      skills: null,
      actions: parsed.actions,
    },
  })

  return {
    user_message: serializeAgentMessage(userResult as never),
    assistant_message: serializeAgentMessage(assistantResult as never),
  }
}
