import * as React from "react"

import { cn } from "@/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "border-foreground bg-card file:text-foreground placeholder:text-muted-foreground selection:bg-sun selection:text-ink flex h-10 w-full min-w-0 rounded-md border-2 px-3 py-1 text-base outline-none transition-shadow file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
        "focus-visible:shadow-brutal-sm focus-visible:bg-card",
        "aria-invalid:border-destructive aria-invalid:shadow-[2px_2px_0_0_var(--destructive)]",
        className
      )}
      {...props}
    />
  )
}

export { Input }
