import { clx } from "@modules/common/components/ui"

const Divider = ({ className }: { className?: string }) => (
  <div
    className={clx("h-px w-full bg-sware-border mt-1", className)}
    aria-hidden="true"
  />
)

export default Divider
