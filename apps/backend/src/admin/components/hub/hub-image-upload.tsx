"use client"

import { ArrowDownTray, Trash } from "@medusajs/icons"
import { IconButton, Text } from "@medusajs/ui"
import { ChangeEvent, DragEvent, useRef, useState } from "react"
import { HUB_IMAGE_EXTENSIONS, formatHubBytes } from "../../lib/hub-api"

type HubImageUploadProps = {
  label: string
  hint: string
  accept?: string
  multiple?: boolean
  selectedFiles: File[]
  onFilesChange: (files: File[]) => void
  onError: (message: string | null) => void
  disabled?: boolean
  existingPreviewUrl?: string | null
  existingLabel?: string | null
  testId?: string
}

const HubImageUpload = ({
  label,
  hint,
  multiple = false,
  selectedFiles,
  onFilesChange,
  onError,
  disabled,
  existingPreviewUrl,
  existingLabel,
  testId = "hub-image-dropzone",
}: HubImageUploadProps) => {
  const [isDragOver, setIsDragOver] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const accept = HUB_IMAGE_EXTENSIONS.map((ext) => `.${ext}`).join(",")

  const emitFiles = (list?: FileList | null) => {
    if (!list || !list.length) return
    onError(null)
    const files = Array.from(list)
    onFilesChange(multiple ? [...selectedFiles, ...files] : files.slice(0, 1))
  }

  const handleDrop = (event: DragEvent<HTMLButtonElement>) => {
    event.preventDefault()
    event.stopPropagation()
    setIsDragOver(false)
    if (disabled) return
    emitFiles(event.dataTransfer?.files ?? null)
  }

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    emitFiles(event.target.files)
    event.target.value = ""
  }

  return (
    <div className="flex flex-col gap-y-2">
      <button
        type="button"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
        onDrop={handleDrop}
        onDragOver={(event) => event.preventDefault()}
        onDragEnter={(event) => {
          event.preventDefault()
          event.stopPropagation()
          if (!disabled) setIsDragOver(true)
        }}
        onDragLeave={(event) => {
          event.preventDefault()
          event.stopPropagation()
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
            setIsDragOver(false)
          }
        }}
        className={`group flex w-full flex-col items-center gap-y-2 rounded-lg border border-dashed bg-ui-bg-component p-8 transition-fg outline-hidden focus:border-solid focus:shadow-borders-focus ${
          isDragOver
            ? "border-ui-border-interactive!"
            : "border-ui-border-strong hover:border-ui-border-interactive focus:border-ui-border-interactive"
        } ${disabled ? "cursor-not-allowed opacity-60" : ""}`}
        data-testid={testId}
      >
        <div className="flex items-center gap-x-2 text-ui-fg-subtle group-disabled:text-ui-fg-disabled">
          <ArrowDownTray />
          <Text>{label}</Text>
        </div>
        <Text
          size="small"
          leading="compact"
          className="text-center text-ui-fg-muted group-disabled:text-ui-fg-disabled"
        >
          {hint}
        </Text>
      </button>
      <input
        hidden
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={handleChange}
        data-testid={`${testId}-input`}
      />

      {selectedFiles.map((file, index) => (
        <div
          key={`${file.name}-${index}`}
          className="flex items-center justify-between gap-3 rounded-lg bg-ui-bg-component px-3 py-2 shadow-elevation-card-rest"
        >
          <div className="flex min-w-0 items-center gap-x-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-ui-border-base bg-ui-bg-subtle text-ui-fg-subtle">
              <ArrowDownTray />
            </div>
            <div className="min-w-0">
              <Text size="small" leading="compact" weight="plus" className="truncate">
                {file.name}
              </Text>
              <Text size="small" leading="compact" className="text-ui-fg-subtle">
                {formatHubBytes(file.size)} ·{" "}
                {file.name.split(".").pop()?.toUpperCase() || "IMAGE"}
              </Text>
            </div>
          </div>
          <IconButton
            type="button"
            size="small"
            variant="transparent"
            onClick={() =>
              onFilesChange(selectedFiles.filter((_, i) => i !== index))
            }
            disabled={disabled}
            aria-label="Hapus file terpilih"
          >
            <Trash />
          </IconButton>
        </div>
      ))}

      {!selectedFiles.length && existingPreviewUrl && (
        <div className="flex items-center gap-x-3 rounded-lg bg-ui-bg-component px-3 py-2 shadow-elevation-card-rest">
          <img
            src={existingPreviewUrl}
            alt={existingLabel ?? label}
            className="h-12 w-12 shrink-0 rounded-md border border-ui-border-base bg-ui-bg-subtle object-cover"
          />
          <Text size="small" leading="compact" className="text-ui-fg-subtle">
            {existingLabel ?? "File saat ini"}
          </Text>
        </div>
      )}
    </div>
  )
}

export default HubImageUpload
