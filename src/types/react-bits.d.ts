// Typed shims for the react-bits .jsx components (tsconfig has allowJs: false).
// Keep these in sync with the props actually read in src/components/*.jsx.

declare module "@/components/AcidSquares" {
  import type { ComponentType } from "react";

  export interface AcidSquaresProps {
    color?: string;
    accentColor?: string;
    secondaryColor?: string;
    tileSize?: number;
    gap?: number;
    roundness?: number;
    softness?: number;
    bulge?: number;
    rotation?: number;
    gloss?: number;
    waves?: number;
    waveScale?: number;
    speed?: number;
    shape?: "square" | "round";
    pulse?: number;
    pulseSpeed?: number;
    pulseSpacing?: number;
    pulseWidth?: number;
    pulseOrigin?: "center" | "random";
    brightness?: number;
    lighting?: "split" | "backlit" | "overhead";
    tilt?: number;
    zoom?: number;
    depth?: number;
    grain?: number;
    fade?: number;
    opacity?: number;
    intro?: boolean;
    mouseInteraction?: boolean;
    hoverEffect?: "press" | "lift" | "none";
    mouseStrength?: number;
    mouseRadius?: number;
    pulseOnClick?: boolean;
    detail?: "low" | "medium" | "high";
    lightMode?: boolean;
    paused?: boolean;
    dpr?: number;
    className?: string;
  }

  const AcidSquares: ComponentType<AcidSquaresProps>;
  export default AcidSquares;
}

declare module "@/components/GlassSurface" {
  import type { ComponentType, CSSProperties, ReactNode } from "react";

  export interface GlassSurfaceProps {
    children?: ReactNode;
    width?: number | string;
    height?: number | string;
    borderRadius?: number;
    borderWidth?: number;
    brightness?: number;
    opacity?: number;
    blur?: number;
    displace?: number;
    backgroundOpacity?: number;
    saturation?: number;
    distortionScale?: number;
    redOffset?: number;
    greenOffset?: number;
    blueOffset?: number;
    xChannel?: "R" | "G" | "B" | "A";
    yChannel?: "R" | "G" | "B" | "A";
    mixBlendMode?: string;
    refraction?: boolean;
    renderer?: "auto" | "webgl" | "mirror" | "svg";
    backdrop?: unknown;
    shape?: string;
    className?: string;
    style?: CSSProperties;
  }

  const GlassSurface: ComponentType<GlassSurfaceProps>;
  export default GlassSurface;
}
