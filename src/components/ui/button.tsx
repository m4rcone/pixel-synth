import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg text-ui font-medium transition-colors outline-none disabled:pointer-events-none disabled:opacity-45 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus aria-invalid:border-danger",
  {
    variants: {
      variant: {
        // The primary action: blue, one per view.
        default:
          "bg-primary text-on-primary font-semibold hover:bg-primary-hover",
        // A confirmed destructive action, in dialogs.
        destructive:
          "bg-danger-solid text-on-primary font-semibold hover:bg-danger-solid/90",
        outline:
          "border border-line-strong bg-raised text-fg hover:border-input hover:text-fg-strong",
        secondary: "bg-sunken text-fg hover:bg-hover",
        ghost: "text-fg hover:bg-hover hover:text-fg-strong",
        link: "text-accent underline decoration-accent/40 underline-offset-4 hover:decoration-accent",
      },
      size: {
        default: "h-9 px-3.5 has-[>svg]:px-3",
        sm: "h-8 gap-1.5 rounded-md px-3 has-[>svg]:px-2.5",
        lg: "h-11 px-5 text-sm has-[>svg]:px-4",
        icon: "size-9",
        "icon-sm": "size-8 rounded-md",
        "icon-lg": "size-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot : "button";

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
