"use client"

import * as React from "react"
import { opticsKey, readGlassLook } from "@/lib/glass-material"
import {
  SPECULAR_STRENGTH,
  buildPaneMaps,
  type GlassOptics,
} from "@/lib/glass-optics"

/**
 * GlassFilter — CSS refraction for every `.glass` element (Chromium).
 *
 * Mount once. Each glass element gets an SVG filter built for its own size
 * and corner radius, set as `--glass-filter: url(#…)`, which the `.glass`
 * utility passes to `backdrop-filter`. The filter follows the same model as
 * the WebGL renderer (see `glass-optics.ts`):
 *
 *   backdrop → frost (mix with a Gaussian blur) → bezel refraction and
 *   interior lens (feDisplacementMap) → specular (feComposite)
 *
 * Saturation and tint stay in CSS (`saturate()` and the background colour).
 * Browsers without SVG backdrop filters keep the plain blur fallback.
 */

const SVG_NS = "http://www.w3.org/2000/svg"
const STEP = 4
const RESIZE_SETTLE_MS = 120

type FilterSpec = {
  width: number
  height: number
  radius: number
  frost: number
  blur: number
  optics: GlassOptics
}

function bucket(value: number) {
  return Math.max(STEP, Math.round(value / STEP) * STEP)
}

function toDataUrl(data: Uint8ClampedArray, width: number, height: number) {
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext("2d")
  if (!ctx) return null
  const image = ctx.createImageData(width, height)
  image.data.set(data)
  ctx.putImageData(image, 0, 0)
  return canvas.toDataURL("image/png")
}

function primitive(name: string, attributes: Record<string, string | number>) {
  const node = document.createElementNS(SVG_NS, name)
  for (const [key, value] of Object.entries(attributes)) {
    node.setAttribute(key, String(value))
  }
  return node
}

function image(href: string, spec: FilterSpec, result: string) {
  return primitive("feImage", {
    href,
    x: 0,
    y: 0,
    width: spec.width,
    height: spec.height,
    preserveAspectRatio: "none",
    result,
  })
}

/** Backdrop mixed with its blur, as the shader's `mix(sharp, blurred, frost)`. */
function frostPrimitives(spec: FilterSpec) {
  if (spec.frost <= 0 || spec.blur <= 0) return []
  return [
    primitive("feGaussianBlur", {
      in: "SourceGraphic",
      stdDeviation: spec.blur,
      edgeMode: "duplicate",
      result: "blurred",
    }),
    primitive("feComposite", {
      in: "SourceGraphic",
      in2: "blurred",
      operator: "arithmetic",
      k1: 0,
      k2: 1 - spec.frost,
      k3: spec.frost,
      k4: 0,
      result: "frosted",
    }),
  ]
}

function buildFilter(id: string, spec: FilterSpec) {
  const maps = buildPaneMaps(spec, spec.optics)
  const displacement = toDataUrl(maps.displacement, maps.width, maps.height)
  const specular = toDataUrl(maps.specular, maps.width, maps.height)
  if (!displacement || !specular) return null

  const filter = primitive("filter", {
    id,
    filterUnits: "objectBoundingBox",
    primitiveUnits: "userSpaceOnUse",
    x: "-5%",
    y: "-5%",
    width: "110%",
    height: "110%",
    "color-interpolation-filters": "sRGB",
  })
  const frost = frostPrimitives(spec)
  filter.append(
    ...frost,
    image(displacement, spec, "map"),
    primitive("feDisplacementMap", {
      in: frost.length ? "frosted" : "SourceGraphic",
      in2: "map",
      scale: maps.scale,
      xChannelSelector: "R",
      yChannelSelector: "G",
      result: "refracted",
    }),
    image(specular, spec, "specular"),
    primitive("feComposite", {
      in: "refracted",
      in2: "specular",
      operator: "arithmetic",
      k1: 0,
      k2: 1,
      k3: SPECULAR_STRENGTH,
      k4: 0,
    }),
  )
  return filter
}

/** Assigns size-matched filters to glass elements and frees unused ones. */
class GlassFilterRegistry {
  private filters = new Map<string, { id: string; node: Element; users: number }>()
  private assigned = new Map<HTMLElement, string>()
  private pending = new Map<HTMLElement, number>()
  private count = 0

  constructor(
    private defs: SVGDefsElement,
    private prefix: string,
  ) {}

  private spec(element: HTMLElement, width: number, height: number): FilterSpec {
    const look = readGlassLook(element)
    const w = bucket(width)
    const h = bucket(height)
    const radius = parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0
    return {
      width: w,
      height: h,
      radius: Math.round(Math.min(radius, Math.min(w, h) / 2)),
      frost: Math.round(look.frost * 100) / 100,
      blur: Math.round(look.blur * 2) / 2,
      optics: look.optics,
    }
  }

  private unassign(element: HTMLElement) {
    const key = this.assigned.get(element)
    if (!key) return
    this.assigned.delete(element)
    const entry = this.filters.get(key)
    if (entry && --entry.users <= 0) {
      entry.node.remove()
      this.filters.delete(key)
    }
  }

  assign(element: HTMLElement, width: number, height: number) {
    if (width < 8 || height < 8) return
    const spec = this.spec(element, width, height)
    const key = `${spec.width}x${spec.height}r${spec.radius}f${spec.frost}b${spec.blur}o${opticsKey(spec.optics)}`
    if (this.assigned.get(element) === key) return

    let entry = this.filters.get(key)
    if (!entry) {
      const id = `${this.prefix}-${++this.count}`
      const node = buildFilter(id, spec)
      if (!node) return
      this.defs.append(node)
      entry = { id, node, users: 0 }
      this.filters.set(key, entry)
    }
    this.unassign(element)
    entry.users += 1
    this.assigned.set(element, key)
    element.style.setProperty("--glass-filter", `url(#${entry.id})`)
  }

  /** Resizes rebuild after the size settles; first sight builds at once. */
  schedule(element: HTMLElement) {
    const rebuild = () => {
      this.pending.delete(element)
      if (!element.isConnected) return this.forget(element)
      this.assign(element, element.offsetWidth, element.offsetHeight)
    }
    if (!this.assigned.has(element)) return rebuild()
    window.clearTimeout(this.pending.get(element))
    this.pending.set(element, window.setTimeout(rebuild, RESIZE_SETTLE_MS))
  }

  forget(element: HTMLElement) {
    window.clearTimeout(this.pending.get(element))
    this.pending.delete(element)
    this.unassign(element)
  }

  /** Re-check every element's look (theme or class changed). */
  revalidate() {
    for (const element of [...this.assigned.keys()]) {
      if (!element.isConnected) this.forget(element)
      else this.assign(element, element.offsetWidth, element.offsetHeight)
    }
  }

  dispose() {
    for (const timer of this.pending.values()) window.clearTimeout(timer)
    for (const element of this.assigned.keys()) element.style.removeProperty("--glass-filter")
    this.defs.replaceChildren()
  }
}

function observeGlass(registry: GlassFilterRegistry) {
  const resizeObserver = new ResizeObserver((entries) => {
    for (const entry of entries) registry.schedule(entry.target as HTMLElement)
  })
  const watch = (root: ParentNode) => {
    if (root instanceof HTMLElement && root.classList.contains("glass")) {
      resizeObserver.observe(root)
    }
    root.querySelectorAll<HTMLElement>(".glass").forEach((el) => resizeObserver.observe(el))
  }
  const unwatch = (root: Node) => {
    if (!(root instanceof HTMLElement)) return
    if (root.classList.contains("glass")) registry.forget(root)
    root.querySelectorAll<HTMLElement>(".glass").forEach((el) => registry.forget(el))
  }

  watch(document)
  const mutationObserver = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      mutation.addedNodes.forEach((node) => node instanceof Element && watch(node))
      mutation.removedNodes.forEach(unwatch)
    }
  })
  mutationObserver.observe(document.body, { childList: true, subtree: true })
  return () => {
    resizeObserver.disconnect()
    mutationObserver.disconnect()
  }
}

function GlassFilter({ id = "glass-liquid" }: { id?: string }) {
  const defsRef = React.useRef<SVGDefsElement | null>(null)

  React.useEffect(() => {
    const defs = defsRef.current
    if (!defs || typeof ResizeObserver === "undefined") return
    if (!CSS.supports("backdrop-filter", "url(#a)")) return

    const registry = new GlassFilterRegistry(defs, id)
    const stopObserving = observeGlass(registry)
    // Theme or material changed on <html>: re-check once the change settles
    // (a slider drag fires many mutations; each rebuild encodes PNG maps).
    let timer = 0
    const themeObserver = new MutationObserver(() => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => registry.revalidate(), RESIZE_SETTLE_MS)
    })
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "style"],
    })

    return () => {
      stopObserving()
      window.clearTimeout(timer)
      themeObserver.disconnect()
      registry.dispose()
    }
  }, [id])

  return (
    <svg
      aria-hidden="true"
      style={{ position: "absolute", width: 0, height: 0, pointerEvents: "none" }}
    >
      <defs ref={defsRef} />
    </svg>
  )
}

export { GlassFilter }
