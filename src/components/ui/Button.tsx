// STUB(Divyansh Rai): placeholder until Divyansh Rai lands real impl
import { forwardRef, type ButtonHTMLAttributes } from "react";

export type ButtonVariant = "primary" | "secondary" | "ghost";

const VARIANTS: Record<ButtonVariant, string> = {
  primary: "border border-accent bg-accent text-surface hover:opacity-90",
  secondary: "border border-line bg-surface text-ink hover:bg-paper",
  ghost: "border border-transparent bg-transparent text-ink hover:bg-line/40",
};

/** Class string for button-looking elements (e.g. a Link styled as a button). */
export function buttonStyles(variant: ButtonVariant = "primary", extra = ""): string {
  return [
    "inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-md px-4 font-sans text-sm font-medium",
    "transition duration-200 ease-out motion-reduce:transition-none",
    "active:scale-[0.97] active:opacity-80 motion-reduce:active:scale-100 motion-reduce:active:opacity-100",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
    "disabled:pointer-events-none disabled:opacity-50",
    VARIANTS[variant],
    extra,
  ]
    .filter(Boolean)
    .join(" ");
}

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", className, ...rest },
  ref
) {
  return <button ref={ref} className={buttonStyles(variant, className)} {...rest} />;
});
