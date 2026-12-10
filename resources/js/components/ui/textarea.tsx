import * as React from "react"

import { cn } from "@/lib/utils"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "border-foreground bg-card placeholder:text-muted-foreground selection:bg-sun selection:text-ink flex min-h-20 w-full rounded-md border-2 px-3 py-2 text-base outline-none transition-shadow disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
        "focus-visible:shadow-brutal-sm",
        "aria-invalid:border-destructive aria-invalid:shadow-[2px_2px_0_0_var(--destructive)]",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
