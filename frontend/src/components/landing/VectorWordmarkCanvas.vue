<script setup>
import { ref, onMounted, onUnmounted } from 'vue'

const props = defineProps({
  text: { type: String, default: 'KLARIX' },
  fontFamily: { type: String, default: '"Bricolage Grotesque", sans-serif' },
  fontWeight: { type: [Number, String], default: 800 },
  background: { type: String, default: 'transparent' },
  textColor: { type: String, default: '#FAFAFA' },
  shade: { type: String, default: '#232328' },
  accent: { type: String, default: 'rgba(203, 255, 0, 0.85)' },
  reach: { type: Number, default: 320 },
  speed: { type: Number, default: 46 },
  damping: { type: Number, default: 58 },
  handleSize: { type: Number, default: 76 },
  handleSpread: { type: Number, default: 30 },
  showLabels: { type: Boolean, default: true },
  trackWindow: { type: Boolean, default: true }
})

const hostRef = ref(null)
const canvasRef = ref(null)
const labelRefs = ref([null, null, null])
const webglFallback = ref(false)

const MAX_DPR = 2
const MAX_TEX = 4096
const HANDLES = 3
const CELL_ASPECT = 0.62
const DRIFT_X = 0.07
const DRIFT_Y = 0.04
const DRIFT_RATE = 1.25
const DRIFT_RATE_Y = 1.25 * 1.3
const SWEEP_RATE = 0.4
const SWEEP_BAND = 0.42
const RESNAP = 0.24
const DAMP_REF = 20
const SPEED_REF = 50
const DOT_DIAMETER = 4 / 440
const DOT_PITCH = 12 / 440

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x)
const fract = (x) => x - Math.floor(x)

function parseColor(input, fallback) {
  if (!input) return fallback
  const s = String(input).trim()
  if (s.startsWith('#')) {
    let h = s.slice(1)
    if (h.length === 3 || h.length === 4) {
      h = h
        .split('')
        .map((c) => c + c)
        .join('')
    }
    if (h.length === 6) h += 'ff'
    if (h.length !== 8) return fallback
    return [
      parseInt(h.slice(0, 2), 16) / 255,
      parseInt(h.slice(2, 4), 16) / 255,
      parseInt(h.slice(4, 6), 16) / 255,
      parseInt(h.slice(6, 8), 16) / 255
    ]
  }
  const m = s.match(/^rgba?\(([^)]+)\)$/i)
  if (!m) return fallback
  const parts = m[1].split(/[\s,/]+/).filter(Boolean)
  if (parts.length < 3) return fallback
  return [
    clamp(parseFloat(parts[0]) / 255, 0, 1),
    clamp(parseFloat(parts[1]) / 255, 0, 1),
    clamp(parseFloat(parts[2]) / 255, 0, 1),
    parts.length > 3 ? clamp(parseFloat(parts[3]), 0, 1) : 1
  ]
}

const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`

const FRAG = `
precision highp float;
uniform sampler2D uMap;
uniform vec2 uRes;
uniform vec2 uAtlas;
uniform vec2 uPtr;
uniform float uReach;
uniform vec3 uText;
uniform vec3 uShade;
uniform vec4 uAccent;
uniform vec2 uV0;
uniform vec2 uV1;
uniform vec2 uV2;
uniform float uHalf;
varying vec2 vUv;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

vec2 blurRG(vec2 uv, float e) {
  vec4 sum = vec4(0.0);
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    float th = radians(fi / 6.0 * 360.0);
    vec2 dir = vec2(cos(th), sin(th));
    vec2 off = dir * (hash(vec2(fi, uv.x + uv.y)) + e);
    sum += texture2D(uMap, uv + off * e);
  }
  return (sum / 6.0).rg;
}

vec2 segment(vec2 p, vec2 a, vec2 b) {
  vec2 ab = b - a;
  vec2 ap = p - a;
  float t = clamp(dot(ap, ab) / max(dot(ab, ab), 1e-8), 0.0, 1.0);
  return vec2(length(ap - ab * t), t);
}

float stroke(float d, float lw, float px) {
  return 1.0 - smoothstep(lw, lw + px, d);
}

float dashedLine(vec2 p, vec2 a, vec2 b, float lw, float px) {
  vec2 s = segment(p, a, b);
  float dash = step(0.5, fract(s.y * length(b - a) * 90.0));
  return stroke(s.x, lw, px) * dash;
}

float boxEdge(vec2 p, vec2 c, float h, float lw, float px) {
  vec2 q = abs(p - c) - vec2(h);
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
  return stroke(abs(d), lw, px);
}

void main() {
  float aspect = uRes.x / max(uRes.y, 1.0);
  vec2 E = (vUv * uRes - (uRes - uAtlas) * 0.5) / max(uAtlas, vec2(1.0));
  float inside = step(0.0, E.x) * step(E.x, 1.0) * step(0.0, E.y) * step(E.y, 1.0);
  vec2 safeUv = clamp(E, 0.0, 1.0);

  float b = clamp(1.0 - E.y * 3.2, 0.0, 1.0) * 0.008;
  vec2 soft = blurRG(safeUv, b);
  vec2 sharp = blurRG(safeUv, b * 0.12);

  float d = length((vUv - uPtr) / vec2(1.0, aspect));
  float k = 1.0 - pow(smoothstep(0.0, max(uReach, 1e-4), d), 2.6);
  float mask = mix(soft.r, sharp.g, k) * inside;
  vec3 fill = mix(uShade, uText, smoothstep(0.0, 1.0, E.y));

  // Illuminate dotted vector paths with Acid Volt where the cursor strikes
  vec3 activeFill = mix(fill, uAccent.rgb, k * 0.55);

  vec2 P = vec2(vUv.x * aspect, vUv.y);
  float px = 1.0 / max(uRes.y, 1.0);
  float lw = px * 0.9;

  float lines = max(
    max(dashedLine(P, uV0, uV1, lw, px), dashedLine(P, uV1, uV2, lw, px)),
    dashedLine(P, uV2, uV0, lw, px)
  );
  float boxes = max(
    max(boxEdge(P, uV0, uHalf, lw, px), boxEdge(P, uV1, uHalf, lw, px)),
    boxEdge(P, uV2, uHalf, lw, px)
  );
  float A = max(lines, boxes) * uAccent.a * (0.28 + 0.72 * (1.0 - vUv.y));

  vec4 card = vec4(activeFill * mask, mask);
  vec4 comp = vec4(uAccent.rgb * A, A) + card * (1.0 - A);
  float footFade = mix(0.36, 1.0, pow(clamp(E.y, 0.0, 1.0), 0.62));
  gl_FragColor = comp * mix(1.0, footFade, inside);
}
`

function compileProgram(gl, vs, fs) {
  const make = (type, src) => {
    const sh = gl.createShader(type)
    gl.shaderSource(sh, src)
    gl.compileShader(sh)
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.warn('VectorWordmark shader error:', gl.getShaderInfoLog(sh))
      return null
    }
    return sh
  }
  const v = make(gl.VERTEX_SHADER, vs)
  const f = make(gl.FRAGMENT_SHADER, fs)
  if (!v || !f) return null
  const prog = gl.createProgram()
  gl.attachShader(prog, v)
  gl.attachShader(prog, f)
  gl.bindAttribLocation(prog, 0, 'aPos')
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null
  return prog
}

function buildAtlas(text, family, weight, drawFontPx, dpr) {
  const probe = document.createElement('canvas').getContext('2d')
  if (!probe) return null

  const setFont = (ctx, px) => {
    ctx.font = `normal ${weight} ${px}px ${family}`
    try {
      if ('letterSpacing' in ctx) ctx.letterSpacing = '-0.04em'
    } catch {
      /* ignore unsupported letterSpacing */
    }
  }

  const measure = (px) => {
    setFont(probe, px)
    const m = probe.measureText(text)
    const asc = m.actualBoundingBoxAscent || px * 0.78
    const desc = m.actualBoundingBoxDescent || px * 0.2
    return { w: Math.max(1, m.width), asc, desc }
  }

  let fpx = Math.max(16, drawFontPx * dpr)
  let m = measure(fpx)
  let pad = fpx * 0.14
  const over = Math.max((m.w + pad * 2) / MAX_TEX, (m.asc + m.desc + pad * 2) / MAX_TEX)
  if (over > 1) {
    fpx = Math.max(16, fpx / over)
    m = measure(fpx)
    pad = fpx * 0.14
  }

  const w = Math.max(2, Math.ceil(m.w + pad * 2))
  const h = Math.max(2, Math.ceil(m.asc + m.desc + pad * 2))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  ctx.fillStyle = '#000000'
  ctx.fillRect(0, 0, w, h)
  setFont(ctx, fpx)
  ctx.textBaseline = 'alphabetic'
  ctx.textAlign = 'left'
  ctx.globalCompositeOperation = 'lighter'

  // Red channel = solid fill
  ctx.fillStyle = '#ff0000'
  ctx.fillText(text, pad, pad + m.asc)

  // Green channel = dotted vector path outline
  const block = m.asc + m.desc
  ctx.strokeStyle = '#00ff00'
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.lineWidth = Math.max(1.5, block * DOT_DIAMETER)
  ctx.setLineDash([0, Math.max(3, block * DOT_PITCH)])
  ctx.strokeText(text, pad, pad + m.asc)

  const cssPerPx = drawFontPx / fpx
  return { canvas, cssW: w * cssPerPx, cssH: h * cssPerPx }
}

let cleanupFn = null

onMounted(() => {
  const host = hostRef.value
  const canvas = canvasRef.value
  if (!host || !canvas) return

  const attrs = {
    alpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: true,
    powerPreference: 'high-performance'
  }

  const gl = canvas.getContext('webgl2', attrs) || canvas.getContext('webgl', attrs)
  if (!gl) {
    webglFallback.value = true
    return
  }

  const isGL2 = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext
  const prog = compileProgram(gl, VERT, FRAG)
  if (!prog) {
    webglFallback.value = true
    return
  }

  const U = {
    map: gl.getUniformLocation(prog, 'uMap'),
    res: gl.getUniformLocation(prog, 'uRes'),
    atlas: gl.getUniformLocation(prog, 'uAtlas'),
    ptr: gl.getUniformLocation(prog, 'uPtr'),
    reach: gl.getUniformLocation(prog, 'uReach'),
    text: gl.getUniformLocation(prog, 'uText'),
    shade: gl.getUniformLocation(prog, 'uShade'),
    accent: gl.getUniformLocation(prog, 'uAccent'),
    v0: gl.getUniformLocation(prog, 'uV0'),
    v1: gl.getUniformLocation(prog, 'uV1'),
    v2: gl.getUniformLocation(prog, 'uV2'),
    half: gl.getUniformLocation(prog, 'uHalf')
  }

  const quad = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, quad)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  gl.disable(gl.BLEND)
  gl.clearColor(0, 0, 0, 0)

  const tex = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, tex)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]))
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)

  let alive = true
  let boxW = Math.max(1, host.offsetWidth)
  let boxH = Math.max(1, host.offsetHeight)
  let boxDirty = true
  let dpr = 1
  let bufW = 0
  let bufH = 0
  let atlasRatioW = 1
  let atlasRatioH = 1
  let atlasKey = ''

  const tc = parseColor(props.textColor, [0.98, 0.98, 0.98, 1])
  const sc = parseColor(props.shade, [0.14, 0.14, 0.16, 1])
  const ac = parseColor(props.accent, [0.8, 1.0, 0.0, 0.85])

  function drawFontPx() {
    const byWidth = (boxW * 0.9) / Math.max(2.6, props.text.length * 0.54)
    const byHeight = boxH * 0.78
    return Math.max(48, Math.min(byWidth, byHeight, 290))
  }

  function resize() {
    boxW = Math.max(1, host.offsetWidth)
    boxH = Math.max(1, host.offsetHeight)
    dpr = Math.min(MAX_DPR, window.devicePixelRatio || 1)
    const w = Math.max(1, Math.round(boxW * dpr))
    const h = Math.max(1, Math.round(boxH * dpr))
    if (w === bufW && h === bufH) return
    bufW = w
    bufH = h
    canvas.width = w
    canvas.height = h
  }

  function rebuildAtlas() {
    const px = drawFontPx()
    const atlas = buildAtlas(props.text, props.fontFamily, props.fontWeight, px, dpr)
    if (!atlas) return
    atlasRatioW = Math.max(1e-4, atlas.cssW / px)
    atlasRatioH = Math.max(1e-4, atlas.cssH / px)

    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas.canvas)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)

    const cw = atlas.canvas.width
    const ch = atlas.canvas.height
    const pot = (cw & (cw - 1)) === 0 && (ch & (ch - 1)) === 0
    if (isGL2 || pot) {
      gl.generateMipmap(gl.TEXTURE_2D)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    } else {
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    }
  }

  const target = { x: 0.28, y: 0.52 }
  const eased = { x: 0.28, y: 0.52 }
  const cells = Array.from({ length: HANDLES }, () => ({ x: 0.5, y: 0.5 }))
  const verts = Array.from({ length: HANDLES }, () => ({ x: 0.5, y: 0.5 }))
  let hasPointer = false
  let lastPointerTime = 0
  let sweepClock = 0
  let driftT = 0

  function snap(x, y, cw, ch) {
    const cx = Math.floor(x / cw)
    const cy = Math.floor(y / ch)
    const found = []
    for (let i = -1; i <= 1; i++) {
      for (let j = -1; j <= 1; j++) {
        const px = (cx + i + 0.5) * cw
        const py = (cy + j + 0.5) * ch
        found.push({ x: px, y: py, d: Math.hypot(px - x, py - y) })
      }
    }
    found.sort((a, b) => a.d - b.d)
    for (let i = 0; i < HANDLES; i++) {
      cells[i].x = found[i + 1].x
      cells[i].y = found[i + 1].y
    }
  }

  const onMove = (e) => {
    const r = host.getBoundingClientRect()
    if (r.width <= 0 || r.height <= 0) return
    // Track across the full Hero viewport if trackWindow is enabled
    const withinVerticalBand = e.clientY >= r.top - 260 && e.clientY <= r.bottom + 260
    if (props.trackWindow && !withinVerticalBand) return

    hasPointer = true
    lastPointerTime = performance.now()
    target.x = clamp((e.clientX - r.left) / r.width, -0.05, 1.05)
    target.y = clamp(1 - (e.clientY - r.top) / r.height, 0.06, 0.94)
  }

  const onLeave = () => {
    hasPointer = false
  }

  const pointerTarget = props.trackWindow ? window : host
  pointerTarget.addEventListener('pointermove', onMove, { passive: true })
  document.addEventListener('pointerleave', onLeave, { passive: true })

  let raf = 0
  let last = 0
  let running = true
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  function sync() {
    if (boxDirty) {
      boxDirty = false
      resize()
    }
    const key = [props.text, props.fontFamily, dpr, Math.ceil(drawFontPx() / 48)].join('|')
    if (key !== atlasKey) {
      atlasKey = key
      rebuildAtlas()
    }
  }

  function step(dt, now) {
    const rate = Math.max(0, props.speed) / SPEED_REF
    const cw = Math.max(0.1, props.handleSpread / 100)
    const ch = cw * CELL_ASPECT
    const aspect = boxW / Math.max(boxH, 1)

    const isIdle = !hasPointer || now - lastPointerTime > 4500
    if (isIdle) {
      const band = (atlasRatioH * drawFontPx()) / Math.max(boxH, 1)
      if (!reducedMotion) target.x += dt * SWEEP_RATE * rate
      target.y = (1 - band) / 2 + SWEEP_BAND * band
      if (target.x > 1.25) {
        target.x = -0.25
        eased.x = -0.25
      }
      sweepClock += dt
      if (sweepClock >= RESNAP) {
        sweepClock = 0
        snap(target.x * aspect, target.y, cw, ch)
      }
    } else {
      snap(target.x * aspect, target.y, cw, ch)
    }

    const damp = clamp((props.damping / 100) * DAMP_REF * dt, 0, 1)
    eased.x += (target.x - eased.x) * damp
    eased.y += (target.y - eased.y) * damp
    if (!reducedMotion) driftT += dt * rate

    for (let i = 0; i < HANDLES; i++) {
      const c = cells[i]
      const sx = Math.round(c.x / cw - 0.5)
      const sy = Math.round(c.y / ch - 0.5)
      const h1 = fract(Math.sin(sx * 127.1 + sy * 311.7) * 43758.5453)
      const h2 = fract(Math.sin(sx * 269.5 + sy * 183.3) * 43758.5453)
      verts[i].x = c.x + DRIFT_X * cw * Math.sin(driftT * DRIFT_RATE + h1 * Math.PI * 2)
      verts[i].y = c.y + DRIFT_Y * ch * Math.sin(driftT * DRIFT_RATE_Y + h2 * Math.PI * 2)
    }
  }

  function writeLabels() {
    if (!props.showLabels) return
    const aspect = boxW / Math.max(boxH, 1)
    const scaledSize = Math.min(props.handleSize, boxH * 0.22)
    const half = scaledSize / 2
    for (let i = 0; i < HANDLES; i++) {
      const el = labelRefs.value[i]
      if (!el) continue
      const bx = verts[i].x / aspect
      const by = verts[i].y
      const gx = Math.round(clamp(bx * 100, 0, 100))
      const gy = Math.round(clamp(by * 100, 0, 100))
      const xPos = bx * boxW - half
      const yPos = (1 - by) * boxH - half - 15
      el.style.transform = `translate3d(${xPos.toFixed(1)}px, ${yPos.toFixed(1)}px, 0)`
      el.textContent = `${gx}, ${gy}`
    }
  }

  function draw() {
    gl.viewport(0, 0, bufW, bufH)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.useProgram(prog)
    gl.uniform1i(U.map, 0)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.uniform2f(U.res, boxW, boxH)
    const px = drawFontPx()
    gl.uniform2f(U.atlas, atlasRatioW * px, atlasRatioH * px)
    gl.uniform2f(U.ptr, eased.x, eased.y)
    gl.uniform1f(U.reach, Math.max(1, props.reach) / Math.max(boxW, 1))
    gl.uniform3f(U.text, tc[0], tc[1], tc[2])
    gl.uniform3f(U.shade, sc[0], sc[1], sc[2])
    gl.uniform4f(U.accent, ac[0], ac[1], ac[2], ac[3])
    gl.uniform2f(U.v0, verts[0].x, verts[0].y)
    gl.uniform2f(U.v1, verts[1].x, verts[1].y)
    gl.uniform2f(U.v2, verts[2].x, verts[2].y)
    const scaledSize = Math.min(props.handleSize, boxH * 0.22)
    gl.uniform1f(U.half, scaledSize / 2 / Math.max(boxH, 1))
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }

  const frame = (now) => {
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0.016
    last = now
    sync()
    step(dt, now)
    writeLabels()
    draw()
    raf = requestAnimationFrame(frame)
  }

  const gate = () => {
    if (running && !document.hidden) {
      if (!raf) {
        last = 0
        raf = requestAnimationFrame(frame)
      }
    } else if (raf) {
      cancelAnimationFrame(raf)
      raf = 0
    }
  }

  const ro = new ResizeObserver(() => {
    boxDirty = true
  })
  ro.observe(host)
  document.addEventListener('visibilitychange', gate)

  if (typeof document !== 'undefined' && document.fonts) {
    document.fonts.ready
      .then(() => {
        if (alive) atlasKey = ''
      })
      .catch(() => {})
  }

  gate()

  cleanupFn = () => {
    alive = false
    running = false
    if (raf) cancelAnimationFrame(raf)
    ro.disconnect()
    pointerTarget.removeEventListener('pointermove', onMove)
    document.removeEventListener('pointerleave', onLeave)
    document.removeEventListener('visibilitychange', gate)
  }
})

onUnmounted(() => {
  if (cleanupFn) cleanupFn()
})
</script>

<template>
  <div
    ref="hostRef"
    class="relative w-full h-full overflow-hidden select-none"
    :style="{ background }"
  >
    <div
      v-if="webglFallback"
      class="w-full h-full flex items-center justify-center font-display font-extrabold tracking-[-0.04em] text-obsidian-ink text-[clamp(4.5rem,17vw,14rem)] leading-none"
    >
      {{ text }}
    </div>

    <template v-else>
      <canvas ref="canvasRef" class="absolute inset-0 w-full h-full block"></canvas>

      <template v-if="showLabels">
        <div
          v-for="i in 3"
          :key="i"
          :ref="(el) => (labelRefs[i - 1] = el)"
          class="hidden sm:block absolute left-0 top-0 pointer-events-none whitespace-nowrap font-mono text-[10px] tracking-[0.1em] uppercase text-volt/85"
        ></div>
      </template>
    </template>
  </div>
</template>