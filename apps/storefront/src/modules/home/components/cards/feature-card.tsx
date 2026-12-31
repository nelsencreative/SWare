import { ReactNode } from "react"

type FeatureCardProps = {
  index: string
  title: string
  description: string
  icon?: ReactNode
}

const FeatureCard = ({ index, title, description, icon }: FeatureCardProps) => {
  return (
    <article className="flex h-full flex-col gap-4 border-r border-b border-sware-border bg-sware-raised p-5 small:p-6">
      <div className="flex items-start justify-between gap-4">
        <span className="flex h-10 w-10 items-center justify-center border border-sware-border font-mono text-xs text-sware-brand">
          {icon ?? index}
        </span>
        <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-sware-subtle">
          {index}
        </span>
      </div>
      <div className="flex flex-col gap-2">
        <h3 className="text-lg font-semibold tracking-tight text-sware-fg">
          {title}
        </h3>
        <p className="text-small-regular text-sware-muted">{description}</p>
      </div>
    </article>
  )
}

export default FeatureCard
