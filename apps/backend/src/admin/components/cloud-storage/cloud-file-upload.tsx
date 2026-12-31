"use client"

import { ArrowDownTray, Trash } from "@medusajs/icons"
import { IconButton, Text } from "@medusajs/ui"
import { ChangeEvent, DragEvent, useRef, useState } from "react"
import {
  ALLOWED_CLOUD_EXTENSIONS,
  formatCloudSize,
} from "../../lib/cloud-api"

type CloudFileUploadProps = {
  existingFile?: {
    name_file: string
    size: number
    format: string
  } | null
  selectedFile: File | null
  onFileChange: (file: File | null) => void
  onError: (message: string | null) => void
  disabled?: boolean
}

const CloudFileUpload = ({
  existingFile,
  selectedFile,
  onFileChange,
  onError,
  disabled,
}: CloudFileUploadProps) => {
  const [isDragOver, setIsDragOver] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const accept = ALLOWED_CLOUD_EXTENSIONS.map((ext) => `.${ext}`).join(",")

  const emitFile = (file?: File | null) => {
    if (!file) return
    onError(null)
    onFileChange(file)
  }

  const handleDrop = (event: DragEvent<HTMLButtonElement>) => {
    event.preventDefault()
    event.stopPropagation()
    setIsDragOver(false)
    if (disabled) return
    emitFile(event.dataTransfer?.files?.[0])
  }

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    emitFile(event.target.files?.[0])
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
          if (
            !event.currentTarget.contains(event.relatedTarget as Node | null)
          ) {
            setIsDragOver(false)
          }
        }}
        className={`group flex w-full flex-col items-center gap-y-2 rounded-lg border border-dashed bg-ui-bg-component p-8 transition-fg outline-hidden focus:border-solid focus:shadow-borders-focus ${
          isDragOver
            ? "border-ui-border-interactive!"
            : "border-ui-border-strong hover:border-ui-border-interactive focus:border-ui-border-interactive"
        } ${disabled ? "cursor-not-allowed opacity-60" : ""}`}
        data-testid="cloud-file-dropzone"
      >
        <div className="flex items-center gap-x-2 text-ui-fg-subtle group-disabled:text-ui-fg-disabled">
          <ArrowDownTray />
          <Text>Upload file</Text>
        </div>
        <Text
          size="small"
          leading="compact"
          className="text-ui-fg-muted group-disabled:text-ui-fg-disabled"
        >
          Drag &amp; drop atau klik untuk memilih file. Maksimal 50 MB.
          Format: {ALLOWED_CLOUD_EXTENSIONS.join(", ")}.
        </Text>
      </button>
      <input
        hidden
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={handleChange}
        data-testid="cloud-file-input"
      />

      {selectedFile ? (
        <div
          className="flex items-center justify-between gap-3 rounded-lg bg-ui-bg-component px-3 py-2 shadow-elevation-card-rest"
          data-testid="cloud-file-preview"
        >
          <div className="flex min-w-0 items-center gap-x-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-ui-border-base bg-ui-bg-subtle text-ui-fg-subtle">
              <ArrowDownTray />
            </div>
            <div className="min-w-0">
              <Text size="small" leading="compact" weight="plus" className="truncate">
                {selectedFile.name}
              </Text>
              <Text
                size="small"
                leading="compact"
                className="text-ui-fg-subtle"
              >
                {formatCloudSize(selectedFile.size)} ·{" "}
                {selectedFile.name.split(".").pop()?.toUpperCase() || "FILE"}
              </Text>
            </div>
          </div>
          <IconButton
            type="button"
            size="small"
            variant="transparent"
            onClick={() => {
              onFileChange(null)
              onError(null)
            }}
            disabled={disabled}
            aria-label="Hapus file terpilih"
            data-testid="remove-selected-cloud-file"
          >
            <Trash />
          </IconButton>
        </div>
      ) : existingFile ? (
        <div
          className="flex items-center justify-between gap-3 rounded-lg bg-ui-bg-component px-3 py-2 shadow-elevation-card-rest"
          data-testid="cloud-existing-file"
        >
          <div className="flex min-w-0 items-center gap-x-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-ui-border-base bg-ui-bg-subtle text-ui-fg-subtle">
              <ArrowDownTray />
            </div>
            <div className="min-w-0">
              <Text size="small" leading="compact" weight="plus" className="truncate">
                {existingFile.name_file}
              </Text>
              <Text
                size="small"
                leading="compact"
                className="text-ui-fg-subtle"
              >
                {formatCloudSize(existingFile.size)} ·{" "}
                {existingFile.format.toUpperCase()}
              </Text>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

export default CloudFileUpload
