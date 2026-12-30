import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "outline" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, string> = {
  primary: "cyber-button hover:brightness-110 active:brightness-95",
  secondary: "border border-brand-400/30 bg-brand-500/10 text-brand-500 hover:bg-brand-500/15",
  outline: "border border-stone-300 bg-stone-100 text-stone-800 hover:border-brand-400 hover:bg-brand-500/10",
  ghost: "text-stone-700 hover:bg-stone-200/60",
  danger: "bg-red-600 text-white hover:bg-red-700 shadow-sm",
};

// Every size is at least 40px tall so thumbs hit it first time; "md" and "lg" are 44px and 48px.
const sizes: Record<Size, string> = {
  sm: "h-10 px-3.5 text-sm",
  md: "h-11 px-5 text-sm",
  lg: "h-12 px-6 text-base",
};

export function buttonStyles({
  variant = "primary",
  size = "md",
  className,
}: { variant?: Variant; size?: Size; className?: string } = {}) {
  return cn(
    "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition active:scale-[0.98]",
    "disabled:pointer-events-none disabled:opacity-50 whitespace-nowrap",
    variants[variant],
    sizes[size],
    className,
  );
}

type ButtonProps = ComponentProps<"button"> & { variant?: Variant; size?: Size };

export function Button({ variant, size, className, type = "button", ...props }: ButtonProps) {
  return <button type={type} className={buttonStyles({ variant, size, className })} {...props} />;
}

type LinkButtonProps = ComponentProps<typeof Link> & { variant?: Variant; size?: Size };

export function LinkButton({ variant, size, className, ...props }: LinkButtonProps) {
  return <Link className={buttonStyles({ variant, size, className })} {...props} />;
}
