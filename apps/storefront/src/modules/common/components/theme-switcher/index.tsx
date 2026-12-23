"use client"

import { useTheme, ThemePreference } from "@modules/common/components/theme-provider"
import { clx } from "@modules/common/components/ui"

const OPTIONS: { value: ThemePreference; label: string; shortLabel: string }[] = [
  { value: "system", label: "System theme", shortLabel: "SYS" },
  { value: "light", label: "Light theme", shortLabel: "LT" },
  { value: "dark", label: "Dark theme", shortLabel: "DK" },
]

const ThemeSwitcher = ({
  className,
  compact = false,
}: {
  className?: string
  compact?: boolean
}) => {
  const { theme, setTheme } = useTheme()

  return (
    <div
      role="group"
      aria-label="Color theme"
      className={clx(
        "flex items-stretch border border-sware-border divide-x divide-sware-border",
        className
      )}
      data-testid="theme-switcher"
    >
      {OPTIONS.map((option) => {
        const active = theme === option.value
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => setTheme(option.value)}
            aria-pressed={active}
            aria-label={option.label}
            title={option.label}
            className={clx(
              "font-mono text-[10px] uppercase tracking-[0.12em] px-2 h-8 transition-colors duration-150",
              active
                ? "bg-sware-brand text-white"
                : "text-sware-muted hover:text-sware-fg hover:bg-sware-surface"
            )}
            data-testid={`theme-option-${option.value}`}
          >
            {compact ? option.shortLabel : option.label.replace(" theme", "")}
          </button>
        )
      })}
    </div>
  )
}

export default ThemeSwitcher
