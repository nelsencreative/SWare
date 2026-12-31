import { MedusaError } from "@medusajs/framework/utils"
import {
  DEFAULT_AGENT_BASE_URL,
  DEFAULT_AGENT_MODEL,
  type AgentSettingsRecord,
} from "../service"

export type OpenAIChatMessage = {
  role: "system" | "user" | "assistant"
  content: string
}

type CallOptions = {
  temperature?: number
  maxTokens?: number
  timeoutMs?: number
}

export const getAgentConfig = (settings: AgentSettingsRecord) => ({
  apiKey: (settings.openai_api_key ?? "").trim(),
  baseUrl: (settings.base_url ?? DEFAULT_AGENT_BASE_URL).trim(),
  model: (settings.model ?? DEFAULT_AGENT_MODEL).trim(),
})

export const getAgentEndpoint = (settings: AgentSettingsRecord): string => {
  const baseUrl = getAgentConfig(settings).baseUrl.replace(/\/+$/, "")
  return baseUrl.endsWith("/chat/completions")
    ? baseUrl
    : `${baseUrl}/chat/completions`
}

export const callOpenAICompatible = async (
  settings: AgentSettingsRecord,
  messages: OpenAIChatMessage[],
  options: CallOptions = {}
): Promise<string> => {
  const config = getAgentConfig(settings)
  if (!config.apiKey) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "API key Agent belum diatur. Buka halaman Automation untuk mengisinya."
    )
  }
  if (!config.baseUrl) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Base URL Agent belum diatur."
    )
  }
  if (!config.model) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Model Agent belum diatur."
    )
  }

  const endpoint = getAgentEndpoint(settings)

  const timeoutMs = options.timeoutMs ?? 45000
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        messages,
        temperature: options.temperature ?? 0.3,
        max_tokens: options.maxTokens ?? 1600,
        stream: false,
      }),
      signal: controller.signal,
    })

    const raw = await response.text()
    let payload: unknown = null
    try {
      payload = raw ? JSON.parse(raw) : null
    } catch {
      payload = null
    }

    if (!response.ok) {
      const errorMessage =
        (payload as { error?: { message?: string }; message?: string } | null)
          ?.error?.message ||
        (payload as { message?: string } | null)?.message ||
        `Permintaan ke AI gagal (HTTP ${response.status}).`
      throw new MedusaError(MedusaError.Types.UNEXPECTED_STATE, errorMessage)
    }

    const content = (
      payload as
        | {
            choices?: Array<{
              message?: {
                content?: string | Array<{ type?: string; text?: string }>
              }
            }>
          }
        | null
    )?.choices?.[0]?.message?.content

    if (typeof content === "string") {
      return content.trim()
    }
    if (Array.isArray(content)) {
      return content
        .map((part) => (part?.type === "text" ? part.text ?? "" : ""))
        .join("")
        .trim()
    }
    throw new MedusaError(
      MedusaError.Types.UNEXPECTED_STATE,
      "Respons AI tidak berisi teks."
    )
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new MedusaError(
        MedusaError.Types.UNEXPECTED_STATE,
        "Permintaan ke AI timeout."
      )
    }
    throw error instanceof MedusaError
        ? error
        : new MedusaError(MedusaError.Types.UNEXPECTED_STATE, String(error))
  } finally {
    clearTimeout(timer)
  }
}
