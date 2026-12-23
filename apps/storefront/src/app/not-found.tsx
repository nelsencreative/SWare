import { ArrowUpRightMini } from "@medusajs/icons"
import { Metadata } from "next"
import Link from "next/link"

export const metadata: Metadata = {
  title: "404",
  description: "Page not found",
}

export default function NotFound() {
  return (
    <div className="content-container flex flex-col gap-6 items-start justify-center min-h-[70vh] py-20">
      <span className="eyebrow">404 / Not found</span>
      <h1 className="text-5xl small:text-7xl font-semibold uppercase tracking-[-0.045em] text-sware-fg leading-[0.95]">
        Page not
        <br />
        <span className="font-serif italic font-normal normal-case text-sware-brand">
          found.
        </span>
      </h1>
      <p className="text-base-regular text-sware-muted max-w-md">
        The page you tried to access does not exist.
      </p>
      <Link
        className="inline-flex h-11 items-center gap-x-2 bg-sware-brand px-5 text-xs font-medium uppercase tracking-[0.08em] text-white transition-colors hover:bg-sware-brand-hover"
        href="/"
      >
        Go to homepage
        <ArrowUpRightMini className="group-hover:rotate-45 ease-in-out duration-150" />
      </Link>
    </div>
  )
}
