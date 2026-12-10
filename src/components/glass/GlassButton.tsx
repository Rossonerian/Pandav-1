"use client";

import Link from "next/link";
import type { MouseEvent, ReactNode } from "react";
import { cn } from "@/lib/utils";

export type GlassButtonVariant = "primary" | "glass" | "square";

interface CommonProps {
  variant?: "primary" | "glass";
  className?: string;
  children?: ReactNode;
  disabled?: boolean;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
  "aria-label"?: string;
}

interface LinkProps extends CommonProps {
  href: string;
  type?: never;
}

interface ButtonProps extends CommonProps {
  href?: undefined;
  type?: "button" | "submit" | "reset";
}

// square is an icon-only 44x44 button and must be labelled.
type SquareProps =
  | { variant: "square"; "aria-label": string; className?: string; children?: ReactNode; disabled?: boolean; onClick?: CommonProps["onClick"]; href?: string; type?: "button" | "submit" | "reset" }
  | (Omit<LinkProps, "variant"> & { variant?: never })
  | (Omit<ButtonProps, "variant"> & { variant?: never });

export type GlassButtonProps = LinkProps | ButtonProps | SquareProps;

const BASE =
  "group relative isolate inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold whitespace-nowrap no-underline outline-none transition-transform duration-200 ease-out select-none active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-[3px] focus-visible:ring-offset-background aria-disabled:pointer-events-none aria-disabled:opacity-50 disabled:pointer-events-none disabled:opacity-50";

const GLASS_TINT =
  "bg-card/80 group-hover:bg-card";

// Primary is a solid amber fill (same in both themes via tokens); glass/square are a
// translucent card surface with a hairline border and foreground text.
const VARIANT: Record<GlassButtonVariant, { root: string; tint: string }> = {
  primary: {
    root: "text-primary-foreground",
    tint: "bg-primary group-hover:bg-[color-mix(in_oklab,var(--primary),var(--foreground)_8%)]",
  },
  glass: { root: "text-foreground", tint: GLASS_TINT },
  square: { root: "size-11 min-w-11 p-0 text-foreground", tint: GLASS_TINT },
};

/**
 * A real <button> or next/link <Link>. The glass is a decorative, aria-hidden
 * CSS layer (blur + tint + hairline). It deliberately does not use the
 * GlassSurface mirror renderer: that clones the nearest opaque ancestor, which
 * includes this button's own label, and refracts it back as a ghost copy with
 * RGB fringing.
 */
export function GlassButton(props: GlassButtonProps) {
  const { className, children, disabled, onClick } = props;
  const variant: GlassButtonVariant = props.variant ?? "primary";
  const style = VARIANT[variant];
  const wraps = typeof className === "string" && /(^|\s)w-full(\s|$)/.test(className);
  const classes = cn(BASE, style.root, wraps && "h-auto min-h-11 py-2 text-left whitespace-normal", className);
  const ariaLabel = props["aria-label"];

  const layers = (
    <>
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-0 rounded-[inherit] border backdrop-blur-md",
          variant === "primary"
            ? "border-transparent"
            : "border-border shadow-[inset_0_1px_0_var(--glass-highlight)]",
        )}
      />
      <span
        aria-hidden="true"
        className={cn("pointer-events-none absolute inset-0 rounded-[inherit] transition-colors duration-200", style.tint)}
      />
      <span className="relative z-10 inline-flex items-center justify-center gap-2">{children}</span>
    </>
  );

  if (props.href !== undefined) {
    if (disabled) {
      return (
        <span aria-disabled="true" aria-label={ariaLabel} className={classes}>
          {layers}
        </span>
      );
    }
    return (
      <Link href={props.href} aria-label={ariaLabel} onClick={onClick} className={classes}>
        {layers}
      </Link>
    );
  }

  return (
    <button
      type={props.type ?? "button"}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={onClick}
      className={classes}
    >
      {layers}
    </button>
  );
}

export default GlassButton;
