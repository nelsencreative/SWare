"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react"

export type ThemePreference = "system" | "light" | "dark"

export const THEME_STORAGE_KEY = "sware-theme"

type ThemeContextValue = {
  theme: ThemePreference
  resolvedTheme: "light" | "dark"
  setTheme: (theme: ThemePreference) => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

const systemPrefersDark = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-color-scheme: dark)").matches

const applyTheme = (preference: ThemePreference) => {
  const resolved =
    preference === "system"
      ? systemPrefersDark()
        ? "dark"
        : "light"
      : preference

  const root = document.documentElement
  root.classList.toggle("dark", resolved === "dark")
  root.dataset.mode = resolved
  root.style.colorScheme = resolved

  return resolved
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemePreference>("system")
  const [resolvedTheme, setResolvedTheme] = useState<"light" | "dark">("light")

  useEffect(() => {
    let stored: ThemePreference = "system"
    try {
      const value = window.localStorage.getItem(THEME_STORAGE_KEY)
      if (value === "light" || value === "dark" || value === "system") {
        stored = value
      }
    } catch {
      stored = "system"
    }
    setThemeState(stored)
    setResolvedTheme(applyTheme(stored))
  }, [])

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)")

    const onChange = () => {
      if (theme === "system") {
        setResolvedTheme(applyTheme("system"))
      }
    }

    media.addEventListener("change", onChange)
    return () => media.removeEventListener("change", onChange)
  }, [theme])

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== THEME_STORAGE_KEY) return
      const value = event.newValue
      const next: ThemePreference =
        value === "light" || value === "dark" || value === "system"
          ? value
          : "system"
      setThemeState(next)
      setResolvedTheme(applyTheme(next))
    }

    window.addEventListener("storage", onStorage)
    return () => window.removeEventListener("storage", onStorage)
  }, [])

  const setTheme = useCallback((next: ThemePreference) => {
    setThemeState(next)
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next)
    } catch {
      // Private mode or blocked storage: the theme still applies for this page.
    }
    setResolvedTheme(applyTheme(next))
  }, [])

  const value = useMemo(
    () => ({ theme, resolvedTheme, setTheme }),
    [theme, resolvedTheme, setTheme]
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) {
    throw new Error("useTheme must be used within ThemeProvider")
  }
  return context
}
