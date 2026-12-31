"use client"

import { useMemo, useState, type ReactNode } from "react"

type MarkdownViewerProps = {
  content: string
  className?: string
  codeBlockClassName?: string
}

type Block =
  | { type: "code"; lang: string; content: string }
  | { type: "heading"; level: number; text: string }
  | { type: "paragraph"; lines: string[] }
  | { type: "list"; ordered: boolean; items: string[] }
  | { type: "quote"; lines: string[] }
  | { type: "hr" }

const INLINE_PATTERN_SOURCE =
  "(`[^`\\n]+`|\\*\\*[^*\\n]+\\*\\*|\\*[^*\\n]+\\*|_[^_\\n]+_|\\[[^\\]\\n]+\\]\\(https?:\\/\\/[^)\\s]+\\))"

const MAX_INLINE_DEPTH = 6

const renderInline = (
  text: string,
  keyPrefix: string,
  depth = 0
): ReactNode[] => {
  if (depth > MAX_INLINE_DEPTH) {
    return [text]
  }
  const nodes: ReactNode[] = []
  let lastIndex = 0
  let match: RegExpExecArray | null
  const pattern = new RegExp(INLINE_PATTERN_SOURCE, "g")
  let index = 0

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index))
    }
    const token = match[0]
    const key = `${keyPrefix}-${index}`
    index += 1

    if (token.startsWith("`") && token.endsWith("`")) {
      nodes.push(
        <code
          key={key}
          className="rounded bg-ui-bg-subtle px-1 py-0.5 font-mono text-[0.82em] text-ui-fg-base"
        >
          {token.slice(1, -1)}
        </code>
      )
    } else if (token.startsWith("**") && token.endsWith("**")) {
      nodes.push(
        <strong key={key} className="font-semibold text-ui-fg-base">
          {renderInline(token.slice(2, -2), key, depth + 1)}
        </strong>
      )
    } else if (token.startsWith("*") && token.endsWith("*")) {
      nodes.push(
        <strong key={key} className="font-semibold text-ui-fg-base">
          {renderInline(token.slice(1, -1), key, depth + 1)}
        </strong>
      )
    } else if (token.startsWith("_") && token.endsWith("_")) {
      nodes.push(
        <em key={key} className="italic text-ui-fg-base">
          {renderInline(token.slice(1, -1), key, depth + 1)}
        </em>
      )
    } else if (token.startsWith("[")) {
      const linkMatch = token.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/)
      if (linkMatch) {
        nodes.push(
          <a
            key={key}
            href={linkMatch[2]}
            target="_blank"
            rel="noreferrer noopener"
            className="text-ui-fg-interactive underline underline-offset-2"
          >
            {linkMatch[1]}
          </a>
        )
      } else {
        nodes.push(token)
      }
    } else {
      nodes.push(token)
    }

    lastIndex = match.index + token.length
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex))
  }
  return nodes
}

const parseBlocks = (content: string): Block[] => {
  const lines = content.replace(/\r\n/g, "\n").split("\n")
  const blocks: Block[] = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]

    if (line.trim().startsWith("```")) {
      const lang = line.trim().slice(3).trim()
      const codeLines: string[] = []
      i += 1
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i])
        i += 1
      }
      if (i < lines.length) i += 1
      blocks.push({ type: "code", lang, content: codeLines.join("\n") })
      continue
    }

    if (!line.trim()) {
      i += 1
      continue
    }

    const heading = line.match(/^(#{1,6})\s+(.*)$/)
    if (heading) {
      blocks.push({
        type: "heading",
        level: heading[1].length,
        text: heading[2].trim(),
      })
      i += 1
      continue
    }

    if (/^\s*(-{3,}|\*{3,})\s*$/.test(line)) {
      blocks.push({ type: "hr" })
      i += 1
      continue
    }

    if (/^\s*>\s?/.test(line)) {
      const quoteLines: string[] = []
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
        quoteLines.push(lines[i].replace(/^\s*>\s?/, ""))
        i += 1
      }
      blocks.push({ type: "quote", lines: quoteLines })
      continue
    }

    if (/^\s*[-*]\s+/.test(line)) {
      const items: string[] = []
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, ""))
        i += 1
      }
      blocks.push({ type: "list", ordered: false, items })
      continue
    }

    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = []
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ""))
        i += 1
      }
      blocks.push({ type: "list", ordered: true, items })
      continue
    }

    const paragraphLines: string[] = []
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith("```") &&
      !/^(#{1,6})\s+/.test(lines[i]) &&
      !/^\s*[-*]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i]) &&
      !/^\s*>\s?/.test(lines[i]) &&
      !/^\s*(-{3,}|\*{3,})\s*$/.test(lines[i])
    ) {
      paragraphLines.push(lines[i])
      i += 1
    }
    blocks.push({ type: "paragraph", lines: paragraphLines })
  }

  return blocks
}

const MarkdownViewer = ({
  content,
  className,
  codeBlockClassName,
}: MarkdownViewerProps) => {
  const blocks = useMemo(() => parseBlocks(content || ""), [content])
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null)

  if (!content?.trim()) {
    return null
  }

  return (
    <div
      className={`flex flex-col gap-y-2 text-sm leading-relaxed text-ui-fg-base ${
        className ?? ""
      }`}
      data-testid="markdown-viewer"
    >
      {blocks.map((block, blockIndex) => {
        if (block.type === "code") {
          return (
            <div
              key={blockIndex}
              className={`overflow-hidden rounded-lg border border-ui-border-base bg-ui-bg-base ${
                codeBlockClassName ?? ""
              }`}
              data-testid="markdown-code-block"
            >
              <div className="flex items-center justify-between border-b border-ui-border-base bg-ui-bg-subtle px-3 py-1.5">
                <span className="font-mono text-[10px] uppercase tracking-wide text-ui-fg-subtle">
                  {block.lang || "code"}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard
                      ?.writeText(block.content)
                      .then(() => {
                        setCopiedIndex(blockIndex)
                        setTimeout(() => setCopiedIndex(null), 1500)
                      })
                      .catch(() => undefined)
                  }}
                  className="font-mono text-[10px] uppercase tracking-wide text-ui-fg-muted hover:text-ui-fg-base"
                >
                  {copiedIndex === blockIndex ? "Tersalin" : "Copy"}
                </button>
              </div>
              <pre className="overflow-x-auto p-3">
                <code className="font-mono text-xs leading-relaxed text-ui-fg-base">
                  {block.content}
                </code>
              </pre>
            </div>
          )
        }

        if (block.type === "heading") {
          const sizes: Record<number, string> = {
            1: "text-lg font-semibold",
            2: "text-base font-semibold",
            3: "text-sm font-semibold",
            4: "text-sm font-semibold",
            5: "text-sm font-medium",
            6: "text-sm font-medium",
          }
          return (
            <div
              key={blockIndex}
              className={`${sizes[block.level] ?? sizes[3]} text-ui-fg-base`}
            >
              {renderInline(block.text, `h-${blockIndex}`)}
            </div>
          )
        }

        if (block.type === "hr") {
          return (
            <hr
              key={blockIndex}
              className="border-ui-border-base"
            />
          )
        }

        if (block.type === "quote") {
          return (
            <blockquote
              key={blockIndex}
              className="border-l-2 border-ui-border-strong pl-3 text-ui-fg-subtle"
            >
              {block.lines.map((line, lineIndex) => (
                <div key={lineIndex}>
                  {renderInline(line, `q-${blockIndex}-${lineIndex}`)}
                </div>
              ))}
            </blockquote>
          )
        }

        if (block.type === "list") {
          const ListTag = block.ordered ? "ol" : "ul"
          return (
            <ListTag
              key={blockIndex}
              className={`flex flex-col gap-y-1 pl-5 ${
                block.ordered ? "list-decimal" : "list-disc"
              }`}
            >
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex}>
                  {renderInline(item, `l-${blockIndex}-${itemIndex}`)}
                </li>
              ))}
            </ListTag>
          )
        }

        return (
          <p key={blockIndex} className="whitespace-pre-wrap break-words">
            {block.lines.map((line, lineIndex) => (
              <span key={lineIndex}>
                {lineIndex > 0 && <br />}
                {renderInline(line, `p-${blockIndex}-${lineIndex}`)}
              </span>
            ))}
          </p>
        )
      })}
    </div>
  )
}

export default MarkdownViewer
