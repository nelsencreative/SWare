import { CreditCard } from "@medusajs/icons"
import { defineRouteConfig } from "@medusajs/admin-sdk"
import {
  Button,
  Container,
  Heading,
  Input,
  Text,
  Textarea,
  toast,
} from "@medusajs/ui"
import { useEffect, useState } from "react"
import {
  adminQrisFetch,
  type AdminQrisSettings,
} from "../../../lib/qris-api"

const MAX_TIMEOUT_MINUTES = 1440

const QrisSettingsPage = () => {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [previewing, setPreviewing] = useState(false)
  const [timeoutValue, setTimeoutValue] = useState("30")
  const [payload, setPayload] = useState("")
  const [previewSvg, setPreviewSvg] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const loadSettings = async () => {
    setLoading(true)
    setError(null)

    try {
      const data = await adminQrisFetch<{
        settings: AdminQrisSettings
        preview_svg: string
      }>("/admin/qris/settings")

      setTimeoutValue(String(data.settings.payment_timeout_minutes))
      setPayload(data.settings.default_qris_payload)
      setPreviewSvg(data.preview_svg)
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to load QRIS settings."
      setError(message)
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadSettings()
  }, [])

  const parseTimeout = () => {
    const value = Number(timeoutValue)

    if (
      !Number.isInteger(value) ||
      value < 1 ||
      value > MAX_TIMEOUT_MINUTES
    ) {
      return null
    }

    return value
  }

  const handlePreview = async () => {
    setPreviewing(true)
    setError(null)

    try {
      const data = await adminQrisFetch<{ preview_svg: string }>(
        "/admin/qris/settings/preview",
        {
          method: "POST",
          body: JSON.stringify({ default_qris_payload: payload }),
        }
      )
      setPreviewSvg(data.preview_svg)
      toast.success("QRIS payload is valid.")
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Invalid QRIS payload."
      setError(message)
      toast.error(message)
    } finally {
      setPreviewing(false)
    }
  }

  const handleSave = async () => {
    const timeout = parseTimeout()

    if (timeout === null) {
      const message = `Payment timeout must be a positive integer between 1 and ${MAX_TIMEOUT_MINUTES} minutes.`
      setError(message)
      toast.error(message)
      return
    }

    setSaving(true)
    setError(null)

    try {
      const data = await adminQrisFetch<{
        settings: AdminQrisSettings
        preview_svg: string
      }>("/admin/qris/settings", {
        method: "POST",
        body: JSON.stringify({
          payment_timeout_minutes: timeout,
          default_qris_payload: payload,
        }),
      })

      setTimeoutValue(String(data.settings.payment_timeout_minutes))
      setPayload(data.settings.default_qris_payload)
      setPreviewSvg(data.preview_svg)
      toast.success("QRIS settings saved.")
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to save QRIS settings."
      setError(message)
      toast.error(message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <Container className="p-6">
        <Text>Loading QRIS settings...</Text>
      </Container>
    )
  }

  return (
    <div className="flex flex-col gap-y-4">
      <Container className="divide-y p-0">
        <div className="flex items-center justify-between px-6 py-4">
          <div>
            <Heading level="h1">QRIS Payment Settings</Heading>
            <Text className="text-ui-fg-subtle" size="small">
              Configure the manual QRIS payment timeout and default payload.
            </Text>
          </div>
        </div>

        <div className="flex flex-col gap-y-6 px-6 py-6">
          <div className="flex max-w-xl flex-col gap-y-2">
            <label htmlFor="qris-timeout" className="txt-compact-small font-medium">
              Payment timeout (minutes)
            </label>
            <Input
              id="qris-timeout"
              type="number"
              min={1}
              max={MAX_TIMEOUT_MINUTES}
              step={1}
              value={timeoutValue}
              onChange={(event) => setTimeoutValue(event.target.value)}
            />
            <Text className="text-ui-fg-subtle" size="small">
              Positive integer between 1 and {MAX_TIMEOUT_MINUTES}. Existing payment
              deadlines are not changed.
            </Text>
          </div>

          <div className="flex max-w-4xl flex-col gap-y-2">
            <label htmlFor="qris-payload" className="txt-compact-small font-medium">
              Default QRIS raw payload
            </label>
            <Textarea
              id="qris-payload"
              rows={5}
              className="font-mono text-xs"
              value={payload}
              onChange={(event) => setPayload(event.target.value)}
            />
            <Text className="text-ui-fg-subtle" size="small">
              The exact payload is stored and snapshotted onto new orders. Existing
              orders keep their original payload snapshot.
            </Text>
          </div>

          <div className="flex max-w-4xl flex-col gap-y-3">
            <Text className="txt-compact-small font-medium">SVG preview</Text>
            {previewSvg ? (
              <div
                className="h-56 w-56 border border-ui-border-base bg-ui-bg-base p-3 text-ui-fg-base"
                dangerouslySetInnerHTML={{ __html: previewSvg }}
              />
            ) : (
              <Text className="text-ui-fg-subtle" size="small">
                Generate a valid preview by saving or validating a payload.
              </Text>
            )}
          </div>

          {error && (
            <Text className="text-ui-fg-error" size="small">
              {error}
            </Text>
          )}

          <div className="flex items-center gap-x-3">
            <Button variant="secondary" onClick={handlePreview} isLoading={previewing}>
              Validate &amp; preview
            </Button>
            <Button variant="primary" onClick={handleSave} isLoading={saving}>
              Save settings
            </Button>
          </div>
        </div>
      </Container>
    </div>
  )
}

export const config = defineRouteConfig({
  label: "QRIS",
  icon: CreditCard,
})

export default QrisSettingsPage
