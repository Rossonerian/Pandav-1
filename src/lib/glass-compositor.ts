import type { GlassLook } from "./glass-material";
import {
  SPECULAR_STRENGTH,
  SURFACE_INDEX,
  lensStrength,
  lightVector,
  refractionProfile,
  type GlassOptics,
} from "./glass-optics";

/**
 * WebGL2 glass compositor. One context serves a whole page:
 *
 * 1. `prepare(source)` uploads the backdrop once per frame. Each blur radius
 *    in use is made once per frame with a separable Gaussian at low resolution.
 * 2. `beginFrame()`, then `drawPane(rect, look, blur)` per pane: Snell's law bezel refraction,
 *    interior lens, specular, saturation and tint (see `glass-optics.ts`;
 *    the CSS renderer bakes the same model into SVG filters).
 */

const QUAD_VERT = /* glsl */ `#version 300 es
uniform vec4 u_rect;        // x, y, w, h in canvas px (y down)
uniform vec2 u_resolution;
out vec2 v_local;           // 0–1 inside the pane
out vec2 v_screen;          // 0–1 on the canvas (y down)
void main() {
  vec2 corner = vec2(float(gl_VertexID & 1), float((gl_VertexID >> 1) & 1));
  vec2 pixel = u_rect.xy + corner * u_rect.zw;
  v_local = corner;
  v_screen = pixel / u_resolution;
  vec2 clip = v_screen * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
}
`;

const FULLSCREEN_VERT = /* glsl */ `#version 300 es
void main() {
  vec2 pos = vec2((gl_VertexID & 1) << 2, (gl_VertexID & 2) << 1) - 1.0;
  gl_Position = vec4(pos, 0.0, 1.0);
}
`;

const GAUSSIAN_FRAG = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D u_source;
uniform vec2 u_target;      // target size in texels
uniform vec2 u_direction;   // (1,0) or (0,1)
uniform float u_sigma;      // in target texels
out vec4 fragColor;
void main() {
  vec2 uv = gl_FragCoord.xy / u_target;
  vec2 stepUv = u_direction / u_target;
  // Pairs of taps share one bilinear fetch (offset at their weighted centre).
  int radius = min(int(ceil(u_sigma * 3.0)), 24);
  float k = -0.5 / max(u_sigma * u_sigma, 1e-4);
  vec4 sum = texture(u_source, uv);
  float norm = 1.0;
  for (int i = 1; i <= radius; i += 2) {
    float w1 = exp(float(i * i) * k);
    float w2 = exp(float((i + 1) * (i + 1)) * k);
    float w = w1 + w2;
    vec2 offset = stepUv * (float(i) + w2 / w);
    sum += (texture(u_source, uv + offset) + texture(u_source, uv - offset)) * w;
    norm += 2.0 * w;
  }
  fragColor = sum / norm;
}
`;

const GLASS_FRAG = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D u_sharp;
uniform sampler2D u_blurred;
uniform vec2 u_resolution;
uniform vec4 u_rect;
uniform float u_radius;
uniform float u_bezelWidth;
uniform float u_ior;
uniform float u_thickness;
uniform float u_maxMag;
uniform float u_effectScale;
uniform float u_lens;
uniform vec3 u_lightDir;
uniform int u_surface;
uniform float u_frost;
uniform float u_saturation;
uniform vec4 u_tint;
in vec2 v_local;
in vec2 v_screen;
out vec4 fragColor;

float squircle(float t) { return pow(max(1e-12, 1.0 - pow(1.0 - t, 4.0)), 0.25); }
float smoother(float t) { return t * t * t * (t * (t * 6.0 - 15.0) + 10.0); }
float surfaceH(float t) {
  if (u_surface == 1) return sqrt(max(0.0, 1.0 - (1.0 - t) * (1.0 - t)));
  if (u_surface == 2) return 1.0 - squircle(t);
  if (u_surface == 3) {
    float s = smoother(t);
    return squircle(t) * (1.0 - s) + (1.0 - squircle(t)) * s;
  }
  return squircle(t);
}
float surfaceSlope(float t) {
  return (surfaceH(min(1.0, t + 0.0005)) - surfaceH(max(0.0, t - 0.0005))) / 0.001;
}

// Signed distance (positive inside) and inward normal, in px.
float field(vec2 p, vec2 size, float r, out vec2 normal) {
  vec2 halfSize = size * 0.5;
  r = min(r, min(halfSize.x, halfSize.y));
  vec2 d = abs(p) - (halfSize - r);
  vec2 o = max(d, 0.0);
  float outside = length(o);
  if (outside > 1e-9) normal = -(o * sign(p)) / outside;
  else if (d.x > d.y) normal = vec2(-sign(p.x), 0.0);
  else normal = vec2(0.0, -sign(p.y));
  return -(outside - r + min(max(d.x, d.y), 0.0));
}

float refractShift(float t) {
  float h = u_thickness * surfaceH(t);
  float slope = u_thickness * surfaceSlope(t);
  if (abs(slope) < 1e-6 || h < 1e-6) return 0.0;
  float a = atan(abs(slope));
  float sinT = sin(a) / u_ior;
  if (sinT >= 1.0) return 0.0;
  float cosT = sqrt(1.0 - sinT * sinT);
  float rx = sin(a) * (cosT - cos(a) / u_ior);
  float ry = -(sin(a) * sin(a) / u_ior + cosT * cos(a));
  return abs(rx * h / abs(ry)) / u_maxMag;
}

void main() {
  vec2 size = u_rect.zw;
  vec2 p = (v_local - 0.5) * size;
  vec2 normal;
  float dist = field(p, size, u_radius, normal);
  if (dist <= 0.0) discard;

  float minSide = min(size.x, size.y);
  float bezel = max(1.0, u_bezelWidth * minSide);
  vec2 offset = p * smoothstep(bezel, 0.5 * minSide, dist) * u_lens;
  float specular = 0.0;

  if (dist < bezel) {
    float t = dist / bezel;
    offset = normal * refractShift(t) * bezel * u_effectScale;
    float slope = surfaceSlope(t) * u_thickness;
    vec3 n = normalize(vec3(-normal * slope, 1.0));
    specular = pow(1.0 - n.z, 2.5) * 0.6 + max(0.0, -dot(n, u_lightDir)) * 0.4;
  }

  vec2 uv = clamp(v_screen + offset / u_resolution, vec2(0.001), vec2(0.999));
  vec3 color = mix(texture(u_sharp, uv).rgb, texture(u_blurred, uv).rgb, u_frost);
  float lum = dot(color, vec3(0.2126, 0.7152, 0.0722));
  color = mix(vec3(lum), color, u_saturation);
  color += specular * ${SPECULAR_STRENGTH.toFixed(3)};
  color = mix(color, u_tint.rgb, u_tint.a);
  fragColor = vec4(color, smoothstep(0.0, 1.25, dist));
}
`;

type Target = { fb: WebGLFramebuffer; tex: WebGLTexture; w: number; h: number };
type Uniforms = Record<string, WebGLUniformLocation | null>;

export interface PaneRect {
  /** Canvas pixels, y down. */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Corner radius in canvas pixels. */
  r: number;
}

function compile(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)!;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error(`Shader: ${gl.getShaderInfoLog(shader)}`);
  }
  return shader;
}

function link(gl: WebGL2RenderingContext, vert: string, frag: string, names: string[]) {
  const program = gl.createProgram()!;
  const vs = compile(gl, gl.VERTEX_SHADER, vert);
  const fs = compile(gl, gl.FRAGMENT_SHADER, frag);
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(`Program: ${gl.getProgramInfoLog(program)}`);
  }
  const uniforms: Uniforms = {};
  for (const name of names) uniforms[name] = gl.getUniformLocation(program, name);
  return { program, uniforms };
}

function createTexture(gl: WebGL2RenderingContext) {
  const tex = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return tex;
}

function createTarget(gl: WebGL2RenderingContext, w: number, h: number): Target {
  const tex = createTexture(gl);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  const fb = gl.createFramebuffer()!;
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { fb, tex, w, h };
}

/** Blur at 1/scale resolution; keep sigma ≤ ~2 texels for a short kernel. */
function blurScale(sigma: number) {
  return Math.max(2, Math.ceil(sigma / 2));
}

const GLASS_UNIFORMS = [
  "u_sharp", "u_blurred", "u_resolution", "u_rect", "u_radius", "u_bezelWidth",
  "u_ior", "u_thickness", "u_maxMag", "u_effectScale", "u_lens", "u_lightDir",
  "u_surface", "u_frost", "u_saturation", "u_tint",
];

export class GlassCompositor {
  private gl: WebGL2RenderingContext;
  private glass: { program: WebGLProgram; uniforms: Uniforms };
  private gaussian: { program: WebGLProgram; uniforms: Uniforms };
  private vao: WebGLVertexArrayObject;
  private sharp: WebGLTexture;
  /** Blurred backdrops for this frame, keyed by Gaussian radius. */
  private blurs = new Map<number, { a: Target; b: Target; fresh: boolean }>();
  private source: TexImageSource | null = null;
  private width = 0;
  private height = 0;

  constructor(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext("webgl2", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      powerPreference: "high-performance",
    });
    if (!gl) throw new Error("WebGL2 not available");
    this.gl = gl;
    this.glass = link(gl, QUAD_VERT, GLASS_FRAG, GLASS_UNIFORMS);
    this.gaussian = link(gl, FULLSCREEN_VERT, GAUSSIAN_FRAG, [
      "u_source", "u_target", "u_direction", "u_sigma",
    ]);
    this.vao = gl.createVertexArray()!;
    this.sharp = createTexture(gl);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  }

  /** Size of the drawing canvas in device pixels. */
  resize(width: number, height: number) {
    if (this.width === width && this.height === height) return;
    this.width = width;
    this.height = height;
    this.gl.canvas.width = width;
    this.gl.canvas.height = height;
  }

  private gaussianPass(source: WebGLTexture, target: Target, direction: [number, number], sigma: number) {
    const { gl } = this;
    const u = this.gaussian.uniforms;
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.fb);
    gl.viewport(0, 0, target.w, target.h);
    gl.bindTexture(gl.TEXTURE_2D, source);
    gl.uniform2f(u.u_target, target.w, target.h);
    gl.uniform2f(u.u_direction, direction[0], direction[1]);
    gl.uniform1f(u.u_sigma, sigma);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /** Upload this frame's backdrop. Blurs are made on demand per radius. */
  prepare(source: TexImageSource) {
    const { gl } = this;
    gl.bindTexture(gl.TEXTURE_2D, this.sharp);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source);
    this.source = source;
    for (const blur of this.blurs.values()) blur.fresh = false;
  }

  private deleteTarget(target: Target) {
    this.gl.deleteFramebuffer(target.fb);
    this.gl.deleteTexture(target.tex);
  }

  /**
   * The backdrop blurred with a Gaussian of `radius` canvas pixels (CSS px ×
   * device pixel ratio), the same radius the CSS renderer gives
   * `feGaussianBlur`. Computed once per frame and radius.
   */
  private blurred(radius: number) {
    const key = Math.round(radius * 2) / 2;
    const scale = blurScale(key);
    const w = Math.max(1, Math.round(this.width / scale));
    const h = Math.max(1, Math.round(this.height / scale));
    let entry = this.blurs.get(key);
    if (entry && (entry.a.w !== w || entry.a.h !== h)) {
      this.deleteTarget(entry.a);
      this.deleteTarget(entry.b);
      entry = undefined;
    }
    if (!entry) {
      entry = { a: createTarget(this.gl, w, h), b: createTarget(this.gl, w, h), fresh: false };
      this.blurs.set(key, entry);
    }
    if (!entry.fresh) {
      this.runBlur(entry, key / scale);
      entry.fresh = true;
    }
    return entry.b.tex;
  }

  private runBlur(entry: { a: Target; b: Target }, sigma: number) {
    const { gl } = this;
    gl.disable(gl.BLEND);
    gl.bindVertexArray(this.vao);
    gl.useProgram(this.gaussian.program);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(this.gaussian.uniforms.u_source, 0);
    this.gaussianPass(this.sharp, entry.a, [1, 0], sigma);
    this.gaussianPass(entry.a.tex, entry.b, [0, 1], sigma);
  }

  /** Set the optics for the next drawPane() calls. `scale` is CSS→canvas px. */
  setOptics(optics: GlassOptics) {
    const { gl } = this;
    const u = this.glass.uniforms;
    gl.useProgram(this.glass.program);
    gl.uniform1f(u.u_bezelWidth, optics.bezelWidth);
    gl.uniform1f(u.u_ior, optics.refractionIndex);
    gl.uniform1f(u.u_thickness, optics.thickness);
    gl.uniform1f(u.u_maxMag, refractionProfile(optics).maxMag);
    gl.uniform1f(u.u_effectScale, optics.effectScale);
    gl.uniform1f(u.u_lens, lensStrength(optics));
    gl.uniform3f(u.u_lightDir, ...lightVector(optics.lightAngle));
    gl.uniform1i(u.u_surface, SURFACE_INDEX[optics.surface] ?? 0);
  }

  /** Clear the drawing canvas before the frame's drawPane() calls. */
  beginFrame() {
    const { gl } = this;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.width, this.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }

  /**
   * Draw one pane into the canvas. Draw all panes first, then copy them out,
   * so the browser snapshots the WebGL canvas once per frame, not per pane.
   */
  drawPane(rect: PaneRect, look: GlassLook, blur: number) {
    const { gl } = this;
    if (!this.source || rect.w <= 0 || rect.h <= 0) return;
    const blurred = this.blurred(blur);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.width, this.height);
    gl.enable(gl.BLEND);

    const u = this.glass.uniforms;
    gl.useProgram(this.glass.program);
    gl.bindVertexArray(this.vao);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.sharp);
    gl.uniform1i(u.u_sharp, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, blurred);
    gl.uniform1i(u.u_blurred, 1);
    gl.uniform2f(u.u_resolution, this.width, this.height);
    gl.uniform4f(u.u_rect, rect.x, rect.y, rect.w, rect.h);
    gl.uniform1f(u.u_radius, rect.r);
    gl.uniform1f(u.u_frost, look.frost);
    gl.uniform1f(u.u_saturation, look.saturate);
    gl.uniform4f(u.u_tint, ...look.tint);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  dispose() {
    const { gl } = this;
    for (const blur of this.blurs.values()) {
      this.deleteTarget(blur.a);
      this.deleteTarget(blur.b);
    }
    this.blurs.clear();
    gl.deleteTexture(this.sharp);
    gl.deleteProgram(this.glass.program);
    gl.deleteProgram(this.gaussian.program);
    gl.deleteVertexArray(this.vao);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}

export function createGlassCompositor(canvas: HTMLCanvasElement) {
  try {
    return new GlassCompositor(canvas);
  } catch {
    return null;
  }
}
