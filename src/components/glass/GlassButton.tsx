"use client";

import Link from "next/link";
import { useSyncExternalStore, type MouseEvent, type ReactNode } from "react";
import GlassSurface from "@/components/GlassSurface";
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
  "group relative isolate inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold whitespace-nowrap no-underline outline-none transition-transform duration-200 ease-out select-none active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100 focus-visible:ring-2 focus-visible:ring-[#A7EBF2] focus-visible:ring-offset-[3px] focus-visible:ring-offset-[#011C40] aria-disabled:pointer-events-none aria-disabled:opacity-50 disabled:pointer-events-none disabled:opacity-50";

const VARIANT: Record<GlassButtonVariant, { root: string; tint: string }> = {
  // Contrast (WCAG): primary #011C40 on ice ~12.9:1. glass #F4FBFC over
  // navy 0.6 on the worst-case ice backdrop #A7EBF2 ~5.2:1 (alpha >= 0.6 needed).
  primary: {
    root: "text-[#011C40]",
    tint: "bg-[rgba(167,235,242,0.9)] group-hover:bg-[rgba(167,235,242,1)]",
  },
  glass: {
    root: "text-[#F4FBFC]",
    tint: "bg-[rgba(1,28,64,0.6)] group-hover:bg-[rgba(1,28,64,0.7)]",
  },
  square: {
    root: "size-11 min-w-11 p-0 text-[#F4FBFC]",
    tint: "bg-[rgba(1,28,64,0.6)] group-hover:bg-[rgba(1,28,64,0.7)]",
  },
};

const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReduced(cb: () => void) {
  const mq = window.matchMedia(REDUCED_QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

function usePrefersReducedMotion() {
  return useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia(REDUCED_QUERY).matches,
    () => false
  );
}

/**
 * A real <button> or next/link <Link>. The liquid surface is a decorative,
 * aria-hidden background layer inside it, so keyboard and screen reader
 * behaviour come from the element itself.
 */
export function GlassButton(props: GlassButtonProps) {
  const { className, children, disabled, onClick } = props;
  const variant: GlassButtonVariant = props.variant ?? "primary";
  const style = VARIANT[variant];
  const reduceMotion = usePrefersReducedMotion();
  const wraps = typeof className === "string" && /(^|\s)w-full(\s|$)/.test(className);
  const classes = cn(BASE, style.root, wraps && "h-auto min-h-11 py-2 text-left whitespace-normal", className);
  const ariaLabel = props["aria-label"];

  const layers = (
    <>
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
        {!reduceMotion && (
          <GlassSurface
            width="100%"
            height="100%"
            borderRadius={999}
            style={{ position: "absolute", inset: 0 }}
          />
        )}
      </span>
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
