"use client"

import { Plus, Trash } from "@medusajs/icons"
import { Button, Select, Text, toast } from "@medusajs/ui"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  createAgentSession,
  deleteAgentSession,
  formatAgentDate,
  listAgentMessages,
  listAgentSessions,
  listAgentSkills,
  sendAgentMessage,
  type AgentMessage,
  type AgentSession,
  type AgentSkill,
} from "../../lib/agent-api"
import MarkdownViewer from "./markdown-viewer"
import { Orb } from "./thinking-orbs"

const MAX_LENGTH = 4000

type SlashState = {
  start: number
  query: string
  options: AgentSkill[]
}

const fileTokenPattern = (fileName: string) => {
  const escaped = fileName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  return new RegExp(`(^|[^A-Za-z0-9_-])${escaped}(?=$|[^A-Za-z0-9_-])`, "i")
}

const AgentChat = () => {
  const [sessions, setSessions] = useState<AgentSession[]>([])
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null)
  const [messages, setMessages] = useState<AgentMessage[]>([])
  const [skills, setSkills] = useState<AgentSkill[]>([])
  const [loadingSessions, setLoadingSessions] = useState(true)
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [sending, setSending] = useState(false)
  const [input, setInput] = useState("")
  const [highlighted, setHighlighted] = useState(0)
  const [error, setError] = useState<string | null>(null)

  const textareaRef = useRef<HTMLTextAreaElement | null>(null)
  const scrollRef = useRef<HTMLDivElement | null>(null)

  const scrollToBottom = useCallback(() => {
    requestAnimationFrame(() => {
      if (scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight
      }
    })
  }, [])

  const loadSessions = useCallback(async (preferId?: string | null) => {
    try {
      const next = await listAgentSessions()
      setSessions(next)
      const target =
        (preferId && next.find((session) => session.id === preferId)?.id) ||
        next[0]?.id ||
        null
      setActiveSessionId((current) => {
        if (preferId && next.some((session) => session.id === preferId)) {
          return preferId
        }
        if (current && next.some((session) => session.id === current)) {
          return current
        }
        return target
      })
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat sesi obrolan."
      )
    } finally {
      setLoadingSessions(false)
    }
  }, [])

  useEffect(() => {
    loadSessions()
    listAgentSkills()
      .then((items) => setSkills(items.filter((skill) => skill.is_active)))
      .catch(() => setSkills([]))
  }, [loadSessions])

  useEffect(() => {
    if (!activeSessionId) {
      setMessages([])
      return
    }
    let cancelled = false
    setLoadingMessages(true)
    listAgentMessages(activeSessionId)
      .then((items) => {
        if (!cancelled) {
          setMessages(items)
          scrollToBottom()
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Gagal memuat pesan."
          )
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingMessages(false)
      })
    return () => {
      cancelled = true
    }
  }, [activeSessionId, scrollToBottom])

  useEffect(() => {
    scrollToBottom()
  }, [messages.length, sending, scrollToBottom])

  const slashState: SlashState | null = useMemo(() => {
    const match = input.match(/(^|\s)\/([a-zA-Z0-9_-]*)$/)
    if (!match) return null
    const query = match[2].toLowerCase()
    const slashStart = input.length - match[2].length - 1
    const options = skills.filter((skill) => {
      const name = skill.name.toLowerCase()
      const file = skill.file_name.toLowerCase()
      return (
        !query ||
        name.startsWith(query) ||
        name.includes(query) ||
        file.startsWith(query) ||
        skill.title.toLowerCase().includes(query)
      )
    })
    if (!options.length) return null
    return { start: slashStart, query, options }
  }, [input, skills])

  useEffect(() => {
    setHighlighted(0)
  }, [slashState?.query, slashState?.options.length])

  const selectedSkills = useMemo(() => {
    return skills.filter((skill) =>
      fileTokenPattern(skill.file_name).test(input)
    )
  }, [input, skills])

  const applySkill = (skill: AgentSkill) => {
    if (slashState) {
      const before = input.slice(0, slashState.start)
      const after = ""
      setInput(`${before}${skill.file_name} ${after}`)
    } else {
      setInput((current) =>
        current.trim() ? `${current.trimEnd()} ${skill.file_name} ` : `${skill.file_name} `
      )
    }
    setSlashStateHighlightReset()
    textareaRef.current?.focus()
  }

  const setSlashStateHighlightReset = () => setHighlighted(0)

  const removeSkill = (skill: AgentSkill, removeAll = false) => {
    const pattern = new RegExp(
      `(^|[^A-Za-z0-9_-])${skill.file_name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?=$|[^A-Za-z0-9_-])`,
      removeAll ? "gi" : "i"
    )
    setInput((current) =>
      current
        .replace(pattern, (_match, prefix: string) => prefix || "")
        .replace(/[ \t]{2,}/g, " ")
        .replace(/^\s+/, "")
    )
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!slashState) {
      return
    }
    if (event.key === "ArrowDown") {
      event.preventDefault()
      setHighlighted((current) => (current + 1) % slashState.options.length)
      return
    }
    if (event.key === "ArrowUp") {
      event.preventDefault()
      setHighlighted(
        (current) =>
          (current - 1 + slashState.options.length) %
          slashState.options.length
      )
      return
    }
    if (event.key === "Enter") {
      event.preventDefault()
      const skill = slashState.options[highlighted] ?? slashState.options[0]
      if (skill) applySkill(skill)
    }
  }

  const handleCreateSession = async () => {
    setError(null)
    try {
      const created = await createAgentSession()
      setSessions((current) => [created, ...current])
      setActiveSessionId(created.id)
      setMessages([])
      textareaRef.current?.focus()
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal membuat sesi baru."
      )
    }
  }

  const handleDeleteSession = async () => {
    if (!activeSessionId) return
    if (!window.confirm("Hapus sesi ini beserta seluruh riwayat obrolannya?")) {
      return
    }
    setError(null)
    try {
      await deleteAgentSession(activeSessionId)
      toast.success("Sesi obrolan dihapus.")
      setActiveSessionId(null)
      setMessages([])
      await loadSessions(null)
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal menghapus sesi."
      )
    }
  }

  const handleSend = async () => {
    const content = input.trim()
    if (!content || sending) return
    setSending(true)
    setError(null)
    const previousInput = input
    setInput("")

    let optimisticId: string | null = null

    try {
      let sessionId = activeSessionId
      if (!sessionId) {
        const created = await createAgentSession()
        setSessions((current) => [created, ...current])
        setActiveSessionId(created.id)
        sessionId = created.id
        setMessages([])
      }

      optimisticId = `temp-${Date.now()}`
      const optimistic: AgentMessage = {
        id: optimisticId,
        session_id: sessionId,
        role: "user",
        content,
        skills: selectedSkills.map((skill) => skill.file_name),
        actions: [],
        created_at: new Date().toISOString(),
      }
      setMessages((current) => [...current, optimistic])
      scrollToBottom()

      const result = await sendAgentMessage(sessionId, content)
      setMessages((current) => [
        ...current.filter((message) => message.id !== optimisticId),
        result.user_message,
        result.assistant_message,
      ])
      setSessions((current) =>
        current.map((session) =>
          session.id === sessionId
            ? {
                ...session,
                message_count: session.message_count + 2,
                last_message: result.assistant_message.content.slice(0, 120),
              }
            : session
        )
      )
      scrollToBottom()
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal mengirim pesan."
      if (optimisticId) {
        setMessages((current) =>
          current.filter((item) => item.id !== optimisticId)
        )
      }
      setError(message)
      setInput(previousInput)
      toast.error(message)
    } finally {
      setSending(false)
    }
  }

  const activeSession = sessions.find(
    (session) => session.id === activeSessionId
  )

  return (
    <div
      className="flex h-full min-h-0 flex-col overflow-hidden rounded-lg border border-ui-border-base bg-ui-bg-base"
      data-testid="agent-chat"
    >
      <div className="flex flex-wrap items-center gap-2 border-b border-ui-border-base px-4 py-3">
        <div className="min-w-0 flex-1">
          <Text size="small" weight="plus" className="block">
            Agent Asisten
          </Text>
          <Text size="small" className="text-ui-fg-subtle">
            AI internal dengan akses snapshot database SWare.
          </Text>
        </div>
        <div className="flex items-center gap-1.5">
          <Select
            value={activeSessionId ?? ""}
            onValueChange={(value) => setActiveSessionId(value || null)}
            disabled={loadingSessions || sessions.length === 0}
          >
            <Select.Trigger className="w-[150px]">
              <Select.Value placeholder="Pilih sesi">
                {activeSession
                  ? `${activeSession.title} (${activeSession.message_count})`
                  : "Pilih sesi"}
              </Select.Value>
            </Select.Trigger>
            <Select.Content>
              {sessions.map((session) => (
                <Select.Item key={session.id} value={session.id}>
                  {session.title} ({session.message_count})
                </Select.Item>
              ))}
            </Select.Content>
          </Select>
          <Button
            type="button"
            size="small"
            variant="secondary"
            onClick={handleCreateSession}
            aria-label="Tambah sesi"
            data-testid="agent-new-session"
          >
            <Plus />
          </Button>
          <Button
            type="button"
            size="small"
            variant="secondary"
            onClick={handleDeleteSession}
            disabled={!activeSessionId}
            aria-label="Hapus sesi"
            data-testid="agent-delete-session"
          >
            <Trash />
          </Button>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="flex min-h-0 flex-1 flex-col gap-y-3 overflow-y-auto px-4 py-4"
        data-testid="agent-chat-messages"
      >
        {loadingSessions || loadingMessages ? (
          <Text size="small" className="text-ui-fg-subtle">
            Memuat obrolan...
          </Text>
        ) : messages.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-y-2 py-8 text-center">
            <Text size="small" weight="plus">
              Mulai percakapan dengan Agent
            </Text>
            <Text size="small" className="max-w-[260px] text-ui-fg-subtle">
              Tanyakan stok produk, customer yang belum dibalas, testimoni
              rating rendah, laporan Need Help, atau gunakan skill dengan
              mengetik "/" di kolom pesan.
            </Text>
          </div>
        ) : (
          messages.map((message) => {
            const isUser = message.role === "user"
            return (
              <div
                key={message.id}
                className={`flex flex-col gap-y-1 ${
                  isUser ? "items-end" : "items-start"
                }`}
                data-testid={`agent-message-${message.role}`}
              >
                <div
                  className={`max-w-[88%] rounded-lg px-3 py-2 ${
                    isUser
                      ? "border border-ui-border-base bg-ui-bg-base-pressed text-ui-fg-base"
                      : "border border-ui-border-base bg-ui-bg-component"
                  }`}
                >
                  {isUser ? (
                    <>
                      <div className="whitespace-pre-wrap break-words text-sm leading-relaxed">
                        {message.content}
                      </div>
                      {!!message.skills?.length && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {message.skills.map((skill) => (
                            <span
                              key={skill}
                              className="rounded border border-ui-border-base/40 px-1.5 py-0.5 font-mono text-[10px]"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      )}
                    </>
                  ) : (
                    <MarkdownViewer content={message.content} />
                  )}
                </div>

                {!isUser && !!message.actions?.length && (
                  <div
                    className="flex flex-wrap gap-1.5"
                    data-testid="agent-quick-actions"
                  >
                    {message.actions.map((action) => (
                      <Button
                        key={`${message.id}-${action.path}`}
                        type="button"
                        size="small"
                        variant="secondary"
                        onClick={() => {
                          window.location.assign(action.path)
                        }}
                        data-testid={`agent-action-${action.path}`}
                      >
                        {action.label}
                      </Button>
                    ))}
                  </div>
                )}

                <Text
                  size="small"
                  className="px-1 text-[10px] text-ui-fg-subtle"
                >
                  {formatAgentDate(message.created_at)}
                </Text>
              </div>
            )
          })
        )}

        {sending && (
          <div className="flex items-start" data-testid="agent-typing">
            <div className="flex items-center gap-2 rounded-lg border border-ui-border-base bg-ui-bg-component px-3 py-2">
              <Orb state="working" size={20} label="Agent sedang berpikir" />
              <Text size="small" className="text-ui-fg-subtle">
                Agent sedang berpikir...
              </Text>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-y-2 border-t border-ui-border-base p-3">
        {!!selectedSkills.length && (
          <div className="flex flex-wrap items-center gap-1.5">
            <Text size="small" className="text-ui-fg-subtle">
              Skills aktif:
            </Text>
            {selectedSkills.map((skill) => (
              <button
                key={skill.id}
                type="button"
                onClick={() => removeSkill(skill)}
                className="inline-flex items-center gap-1 rounded border border-ui-border-base bg-ui-bg-subtle px-2 py-0.5 font-mono text-[10px] text-ui-fg-base hover:border-ui-border-interactive"
                title={`Batalkan skill ${skill.file_name}`}
                data-testid={`agent-skill-chip-${skill.name}`}
              >
                {skill.file_name}
                <span aria-hidden="true">×</span>
              </button>
            ))}
            {selectedSkills.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  let next = input
                  for (const skill of selectedSkills) {
                    next = next.replace(
                      new RegExp(
                        `(^|[^A-Za-z0-9_-])${skill.file_name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?=$|[^A-Za-z0-9_-])`,
                        "gi"
                      ),
                      "$1"
                    )
                  }
                  setInput(next.replace(/[ \t]{2,}/g, " ").trimStart())
                }}
                className="font-mono text-[10px] uppercase tracking-wide text-ui-fg-subtle underline hover:text-ui-fg-base"
                data-testid="agent-skill-clear-all"
              >
                Batalkan skill
              </button>
            )}
          </div>
        )}

        <div className="relative">
          {slashState && (
            <div
              className="absolute bottom-full left-0 right-0 z-20 mb-2 max-h-56 overflow-y-auto rounded-lg border border-ui-border-base bg-ui-bg-base p-1 shadow-lg"
              data-testid="agent-slash-menu"
            >
              <Text
                size="small"
                className="px-2 py-1 text-[10px] uppercase tracking-wide text-ui-fg-subtle"
              >
                Quick Action Skill
              </Text>
              {slashState.options.map((skill, index) => (
                <button
                  key={skill.id}
                  type="button"
                  onMouseDown={(event) => {
                    event.preventDefault()
                    applySkill(skill)
                  }}
                  className={`flex w-full flex-col items-start rounded px-2 py-1.5 text-left ${
                    index === highlighted ? "bg-ui-bg-highlight" : ""
                  }`}
                  data-testid={`agent-slash-option-${skill.name}`}
                >
                  <span className="font-mono text-xs text-ui-fg-base">
                    {skill.file_name}
                  </span>
                  <span className="text-xs text-ui-fg-subtle">
                    {skill.title}
                    {skill.description ? ` — ${skill.description}` : ""}
                  </span>
                </button>
              ))}
            </div>
          )}

          <textarea
            ref={textareaRef}
            rows={2}
            value={input}
            onChange={(event) => setInput(event.target.value.slice(0, MAX_LENGTH))}
            onKeyDown={handleKeyDown}
            placeholder="Ketik pesan untuk Agent... (gunakan / untuk skill)"
            className="min-h-[68px] w-full resize-none rounded-lg border border-ui-border-base bg-ui-bg-field px-3 py-2 text-sm text-ui-fg-base outline-none placeholder:text-ui-fg-subtle focus:border-ui-border-interactive"
            data-testid="agent-input"
          />
        </div>

        {error && (
          <Text size="small" className="text-ui-fg-error" data-testid="agent-error">
            {error}
          </Text>
        )}

        <div className="flex items-center justify-between gap-3">
          <Text size="small" className="text-[10px] text-ui-fg-subtle">
            {input.length}/{MAX_LENGTH} · Enter hanya untuk baris baru / pilih
            skill
          </Text>
          <Button
            type="button"
            size="small"
            variant="primary"
            onClick={handleSend}
            isLoading={sending}
            disabled={!input.trim() || sending}
            data-testid="agent-send-button"
          >
            Send
          </Button>
        </div>
      </div>
    </div>
  )
}

export default AgentChat
