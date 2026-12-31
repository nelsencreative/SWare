import { ReactNode } from "react"

type FaqItemProps = {
  question: string
  answer: ReactNode
  defaultOpen?: boolean
}

const FaqItem = ({ question, answer, defaultOpen }: FaqItemProps) => {
  return (
    <details className="faq-item group border-b border-sware-border" open={defaultOpen}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sware-brand">
        <span className="text-base font-medium tracking-tight text-sware-fg group-hover:text-sware-brand transition-colors">
          {question}
        </span>
        <span
          aria-hidden="true"
          className="faq-icon flex h-7 w-7 shrink-0 items-center justify-center border border-sware-border font-mono text-sm text-sware-fg transition-transform duration-200"
        >
          +
        </span>
      </summary>
      <div className="pb-5 pr-10 text-small-regular leading-relaxed text-sware-muted">
        {answer}
      </div>
    </details>
  )
}

export default FaqItem
