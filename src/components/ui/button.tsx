import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-medium transition-colors outline-none disabled:pointer-events-none disabled:opacity-40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus aria-invalid:border-danger",
  {
    variants: {
      variant: {
        // The one filled control of a view: ink on paper.
        default: "bg-primary text-on-primary hover:bg-primary-hover",
        // A confirmed destructive action, in dialogs.
        destructive: "bg-danger-solid text-on-primary hover:bg-danger-solid/90",
        // The second call to action beside the primary one.
        outline: "border border-fg text-fg hover:bg-hover",
        // Secondary actions inside panels and menus: a hairline.
        quiet:
          "border border-line text-fg hover:border-line-strong hover:bg-hover",
        secondary: "bg-sunken text-fg hover:bg-hover",
        ghost: "text-fg hover:bg-hover hover:text-fg-strong",
        link: "text-fg underline decoration-fg/40 underline-offset-4 hover:decoration-fg",
      },
      size: {
        default: "h-10 px-4.5 has-[>svg]:px-4",
        sm: "text-ui h-8 gap-1.5 px-3.5 has-[>svg]:px-3",
        lg: "text-cta h-12 px-5.5 has-[>svg]:px-5",
        icon: "size-10",
        "icon-sm": "size-8",
        "icon-lg": "size-12",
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
