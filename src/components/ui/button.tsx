"use client";

import { forwardRef } from "react";
import { Slot } from "@radix-ui/react-slot";
import { cn } from "@/lib/utils";

type Variant = "default" | "secondary" | "outline" | "ghost" | "danger" | "subtle";
type Size = "sm" | "md" | "lg" | "icon" | "icon-sm";

const VARIANTS: Record<Variant, string> = {
  default: "bg-brand text-[#04170c] hover:bg-[#4bec95] shadow-[0_8px_24px_-12px_rgba(37,224,124,0.9)] font-semibold",
  secondary: "bg-surface-3 text-white hover:bg-[#252b35]",
  outline: "border border-line bg-transparent text-white hover:border-white/30 hover:bg-white/5",
  ghost: "text-muted hover:bg-white/10 hover:text-white",
  danger: "bg-red-500/90 text-white hover:bg-red-500",
  subtle: "bg-white/5 text-white hover:bg-white/10",
};

const SIZES: Record<Size, string> = {
  sm: "h-8 gap-1.5 px-3 text-xs",
  md: "h-10 gap-2 px-4 text-sm",
  lg: "h-12 gap-2 px-6 text-sm",
  icon: "h-10 w-10",
  "icon-sm": "h-8 w-8",
};

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  asChild?: boolean;
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = "default", size = "md", asChild = false, type = "button", ...props },
  ref,
) {
  const Component = asChild ? Slot : "button";
  return (
    <Component
      ref={ref}
      type={asChild ? undefined : type}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full transition-all duration-200 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.97]",
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...props}
    />
  );
});

export const IconButton = forwardRef<HTMLButtonElement, ButtonProps>(function IconButton(
  { className, variant = "ghost", size = "icon", ...props },
  ref,
) {
  return <Button ref={ref} variant={variant} size={size} className={className} {...props} />;
});
