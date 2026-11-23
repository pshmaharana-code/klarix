<script setup>
import { ref, onMounted, onUnmounted, watch } from 'vue'

const props = defineProps({
  // -1 = free live cursor tracking, 0 = left reel, 1 = center reel, 2 = right reel
  focusSlot: { type: Number, default: -1 },
  // 'volt' (default / winner) | 'alert' (below baseline)
  eyeTone: { type: String, default: 'volt' },
  // Increment to trigger a celebration hop + happy ^^ eyes
  hopTick: { type: Number, default: 0 }
})

const hostRef = ref(null)
const canvasRef = ref(null)
const failed = ref(false)

const REF_W = 1200
const REF_H = 520
const REF_ASPECT = REF_W / REF_H

const CAM_Y = 3.25
const FRAME_UNITS = 7.8
const ROLL_CY = 2.95 - CAM_Y
const HEAD_Y = 4.08
const PIVOT_Y = 2.55
const LOOK_Z = 7.0
const BODY_SHARE = 0.28
const HEAD_ROLL = -0.16
const EYE_X = 0.62
const EYE_UP = 0.44
const EYE_DOWN = 0.24

const BLINK_S = 0.16
const HOP_CROUCH = 0.06
const HOP_AIR = 0.36
const LAND_S = 0.42
const JOY_S = 0.9

// Snappy, responsive walking kinetics
const STRIDE = 0.82
const STEP_LIFT = 0.2
const WADDLE = 0.08
const BOB = 0.055
const ARM_SWING = 0.55
const WALK_TURN = 0.46
const WALK_MARGIN = 2.65
const WALK_START = 0.06

const ARM_REST = 0.28
const WAVE_UP = 0.26
const WAVE_HOLD = 0.85
const WAVE_DOWN = 0.28
const WAVE_RAISE = 2.0
const WAVE_SWAY = 0.28
const WAVE_HZ = 2.4

// Crisp neutral studio lighting for matte anodized obsidian
const SKY = [0.48, 0.5, 0.55]
const SKY_UP = [0.065, 0.07, 0.08]
const SKY_SIDE = [0.055, 0.06, 0.07]
const SKY_AWAY = [-0.12, -0.12, -0.11]
const SUN = [0.4, 0.41, 0.44]

const DPR_CAP = 1.75
const PIXEL_BUDGET = 720000
const LEVELS = [1, 0.85, 0.72, 0.6]

const lin = (c) => Math.pow(c, 2.2)
const CLAY_LIN = [0xee, 0xef, 0xeb].map((c) => lin(c / 255))

function hexToRgb(hex) {
  const h = hex.replace('#', '')
  return [
    parseInt(h.slice(0, 2), 16) / 255,
    parseInt(h.slice(2, 4), 16) / 255,
    parseInt(h.slice(4, 6), 16) / 255
  ]
}

const VERT = `#version 300 es
in vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`

const FRAG = `#version 300 es
precision highp float;
precision highp int;

uniform vec2 uRes;
uniform float uS;
uniform vec2 uOff;
uniform vec2 uRoll;
uniform float uD;
uniform mat3 uW2S;
uniform float uScale;
uniform float uHop;
uniform vec2 uSq;
uniform mat3 uBody;
uniform mat3 uHead;
uniform vec4 uEye;
uniform vec3 uBoxMin;
uniform vec3 uBoxMax;
uniform vec3 uSun;
uniform vec3 uSunCol;
uniform vec3 uSky;
uniform vec3 uSkyUp;
uniform vec3 uSkySide;
uniform vec3 uSkyAway;
uniform float uSoft;
uniform float uAO;
uniform float uShDepth;
uniform vec3 uClay;
uniform vec3 uVisor;
uniform vec3 uEyeCol;
uniform float uGlow;
uniform float uWalkX;
uniform vec2 uFeet;
uniform vec4 uArms;
uniform vec2 uArmExt;
uniform vec4 uBodyBox;
uniform int uSamples;

out vec4 fragColor;

#define CAM_Y ${CAM_Y.toFixed(3)}
#define FRAME_UNITS ${FRAME_UNITS.toFixed(3)}
#define ROLL_CY ${ROLL_CY.toFixed(3)}
#define HEAD_C vec3(0.0, ${HEAD_Y.toFixed(3)}, 0.0)
#define PIVOT vec3(0.0, ${PIVOT_Y.toFixed(3)}, 0.0)
#define SHOULDER vec3(1.017, 1.62, 0.05)
#define HEAD_B vec3(2.9, 2.32, 1.0)
#define BODY_C vec3(0.0, uBodyBox.x, 0.0)
#define BODY_B uBodyBox.yzw
#define REACH 1.5

float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}

float smax(float a, float b, float k) {
  return -smin(-a, -b, k);
}

float sdRR(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

float sdBox(vec3 p, vec3 b) {
  vec3 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0);
}

float sdRBox(vec3 p, vec3 b, float r) {
  vec3 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r;
}

float sdEll(vec3 p, vec3 r) {
  float k0 = length(p / r);
  float k1 = length(p / (r * r));
  return k0 * (k0 - 1.0) / k1;
}

float sdArc(vec2 p, vec2 sc, float ra, float rb) {
  p.x = abs(p.x);
  return ((sc.y * p.x > sc.x * p.y) ? length(p - sc * ra) : abs(length(p) - ra)) - rb;
}

float sdEll2(vec2 p, vec2 r) {
  float k0 = length(p / r);
  float k1 = max(length(p / (r * r)), 1e-4);
  return k0 * (k0 - 1.0) / k1;
}

float extrude(float d2, float z, float hz, float re) {
  vec2 w = vec2(d2 + re, abs(z) - hz + re);
  return min(max(w.x, w.y), 0.0) + length(max(w, 0.0)) - re;
}

vec2 head(vec3 p, bool fine) {
  float sh = extrude(sdEll2(p.xy, vec2(2.5, 2.3)), p.z, 0.95, 0.8);
  vec2 v = p.xy - vec2(0.0, -0.1);
  sh = smax(sh, -extrude(sdEll2(v, vec2(2.02, 1.8)), p.z - 0.95, 0.3, 0.05), 0.16);
  vec3 e = vec3(abs(p.x) - 2.6, p.y, p.z + 0.05);
  vec2 we = vec2(length(e.yz) - 0.42, abs(e.x) - 0.06);
  float ear = min(max(we.x, we.y), 0.0) + length(max(we, 0.0)) - 0.2;
  sh = smin(sh, ear, 0.05);
  if (!fine) return vec2(sh, 1.0);
  vec2 n = v / vec2(1.98, 1.76);
  float sz = p.z - 0.62 + 0.12 * dot(n, n);
  float scr = extrude(sdEll2(v, vec2(1.98, 1.76)), sz, 0.34, 0.17) * 0.9;
  return sh < scr ? vec2(sh, 1.0) : vec2(scr, 2.0);
}

float body(vec3 p) {
  float lift = mix(uFeet.x, uFeet.y, smoothstep(-0.3, 0.3, p.x));
  vec3 q = p;
  q.y -= lift * (1.0 - smoothstep(0.0, 1.0, q.y));
  float d = sdRBox(q - vec3(0.0, 1.05, 0.0), vec3(0.99, 1.05, 0.72), 0.5);

  vec2 ta = vec2(abs(q.x), q.y + 0.06);
  float tri = max(dot(ta, vec2(0.33, 0.944)) - 0.3 * 0.944, -ta.y);
  d = smax(d, -max(tri, abs(q.z) - 1.4), 0.17);
  d *= 1.0 - 1.1 * max(uFeet.x, uFeet.y);

  vec2 arm = p.x > 0.0 ? uArms.zw : uArms.xy;
  float ext = p.x > 0.0 ? uArmExt.y : uArmExt.x;
  vec3 a = p;
  a.x = abs(a.x);
  a -= SHOULDER;
  float c1 = cos(arm.y), s1 = sin(arm.y);
  a.yz = mat2(c1, s1, -s1, c1) * a.yz;
  float c2 = cos(arm.x), s2 = sin(arm.x);
  a.xy = vec2(a.x * c2 + a.y * s2, -a.x * s2 + a.y * c2);
  a.y += 0.3 + 0.5 * ext;
  return smin(d, sdEll(a, vec3(0.24 - 0.03 * ext, 0.37 + 0.5 * ext, 0.25 - 0.03 * ext)), 0.06);
}

vec3 toBody(vec3 ps) {
  vec3 pr = ps;
  pr.x -= uWalkX;
  pr.y -= uHop;
  pr /= vec3(uSq.x, uSq.y, uSq.x);
  return uBody * pr;
}

vec3 toHead(vec3 pr) {
  return uHead * (pr - PIVOT) + PIVOT - HEAD_C;
}

vec2 sceneD(vec3 ps, bool fine) {
  float kq = min(uSq.x, uSq.y);
  vec3 pr = toBody(ps);
  vec3 ph = toHead(pr);
  float bh = sdBox(ph, HEAD_B) * kq;
  float bb = sdBox(pr - BODY_C, BODY_B) * kq;
  float far = min(bh, bb);
  if (far > REACH) return vec2(far, 1.0);

  vec2 res = vec2(1e5, 1.0);
  if (bh < bb) {
    res = head(ph, fine);
    res.x *= kq;
    if (bb < res.x) {
      float d = body(pr) * kq;
      if (d < res.x) res = vec2(d, 1.0);
    }
  } else {
    res = vec2(body(pr) * kq, 1.0);
    if (bh < res.x) {
      vec2 h = head(ph, fine);
      h.x *= kq;
      if (h.x < res.x) res = h;
    }
  }
  return res;
}

float mapD(vec3 p) { return sceneD(uW2S * p, true).x * uScale; }
float mapC(vec3 p) { return sceneD(uW2S * p, false).x * uScale; }

vec3 calcN(vec3 p, float d0, float e) {
  return normalize(vec3(
    mapD(p + vec3(e, 0.0, 0.0)),
    mapD(p + vec3(0.0, e, 0.0)),
    mapD(p + vec3(0.0, 0.0, e))
  ) - d0);
}

vec2 boxT(vec3 ro, vec3 rd) {
  vec3 o = uW2S * ro;
  vec3 d = uW2S * rd;
  vec3 inv = 1.0 / d;
  vec3 t0 = (uBoxMin - o) * inv;
  vec3 t1 = (uBoxMax - o) * inv;
  vec3 lo = min(t0, t1), hi = max(t0, t1);
  return vec2(max(max(lo.x, lo.y), lo.z), min(min(hi.x, hi.y), hi.z));
}

vec2 slab(vec3 o, vec3 d, vec3 c, vec3 b) {
  vec3 inv = 1.0 / d;
  vec3 t0 = (c - b - o) * inv;
  vec3 t1 = (c + b - o) * inv;
  vec3 lo = min(t0, t1), hi = max(t0, t1);
  return vec2(max(max(lo.x, lo.y), lo.z), min(min(hi.x, hi.y), hi.z));
}

vec2 spanWith(vec2 s, vec2 b) {
  return b.y > max(b.x, 0.0) ? vec2(min(s.x, b.x), max(s.y, b.y)) : s;
}

float softShadow(vec3 ro, vec3 rd) {
  vec2 bt = boxT(ro, rd);
  if (bt.y <= max(bt.x, 0.0)) return 1.0;
  float t = max(bt.x, 0.04 * uScale);
  float res = 1.0;
  for (int i = 0; i < 12; i++) {
    float h = mapC(ro + rd * t);
    res = min(res, uSoft * h / t);
    t += clamp(h, 0.06 * uScale, 0.85 * uScale);
    if (res < 0.005 || t > bt.y) break;
  }
  res = clamp(res, 0.0, 1.0);
  return res * res * (3.0 - 2.0 * res);
}

float calcAO(vec3 p, vec3 n) {
  float occ = 0.0, sc = 1.0;
  for (int i = 0; i < 3; i++) {
    float h = (0.04 + 0.18 * float(i)) * uScale;
    occ += (h - mapD(p + n * h)) * sc;
    sc *= 0.72;
  }
  return mix(0.36, 1.0, clamp(1.0 - uAO * 1.45 * occ / uScale, 0.0, 1.0));
}

float eyeSD(vec2 p) {
  vec2 q = p - vec2(uEye.x, -0.22 + uEye.y);
  q.x = abs(q.x) - 0.52;
  float hy = max(0.38 * uEye.z, 0.03);
  float rect = sdRR(q, vec2(0.36, hy), min(0.11, hy));
  float arc = sdArc(q + vec2(0.0, 0.15), vec2(0.906, 0.423), 0.28, 0.07);
  return mix(rect, arc, uEye.w);
}

void main() {
  vec3 ro = vec3(0.0, CAM_Y, uD);
  float pxk = FRAME_UNITS / (uS * uD);
  vec3 os = uW2S * ro;
  vec3 sqv = vec3(uSq.x, uSq.y, uSq.x);
  vec3 ob = uBody * ((os - vec3(uWalkX, uHop, 0.0)) / sqv);
  vec3 ohd = uHead * (ob - PIVOT) + PIVOT - HEAD_C;
  float kq = min(uSq.x, uSq.y);

  vec4 acc = vec4(0.0);
  float cnt = 0.0;
  bool edge = false;
  vec4 colC = vec4(0.0), colO = vec4(0.0);
  bool hitC = false, haveO = false;
  float idC = 0.0, tWarm = 0.0;

  for (int s = 0; s < 3; s++) {
    if (s >= uSamples) break;
    if (s > 0 && !edge) break;
    float a = 0.7854 + float(s - 1) * 3.14159;
    vec2 off = s == 0 ? vec2(0.0) : 0.35 * vec2(cos(a), sin(a));
    vec2 fc = gl_FragCoord.xy + off - 0.5 * uRes - uOff;
    vec2 q = fc / uS * FRAME_UNITS - vec2(0.0, ROLL_CY);
    q = mat2(uRoll.x, uRoll.y, -uRoll.y, uRoll.x) * q + vec2(0.0, ROLL_CY);
    vec3 rd = normalize(vec3(q, -uD));
    float tf = rd.y < 0.0 ? -ro.y / rd.y : 1e9;

    vec3 ds = uW2S * rd;
    vec3 db = uBody * (ds / sqv);
    vec2 span = vec2(1e9, -1e9);
    span = spanWith(span, slab(ohd, uHead * db, vec3(0.0), HEAD_B + 0.02));
    span = spanWith(span, slab(ob, db, BODY_C, BODY_B + 0.02));

    bool hit = false;
    float t = max(max(span.x, 0.0), tWarm);
    float tEnd = min(span.y, tf);
    float hitAt = s == 0 ? 0.28 : 0.42;
    int steps = s == 0 ? 58 : 26;
    float rmin = 1e9, near = 1e9, prevR = 1e9;
    vec2 hitD = vec2(0.0, 1.0);

    if (tEnd > t) {
      float w = 1.35, lastD = 0.0, stepLen = 0.0;
      for (int i = 0; i < 58; i++) {
        if (i >= steps) break;
        vec2 dd = sceneD(uW2S * (ro + rd * t), true);
        float d = dd.x * uScale;
        bool fail = w > 1.0 && (d + lastD) < stepLen;
        if (fail) {
          t -= stepLen - lastD;
          stepLen = lastD;
          w = 1.0;
        } else {
          float fp = pxk * t;
          if (d < hitAt * fp) { hit = true; hitD = vec2(d, dd.y); break; }
          float r = d / fp;
          if (s == 0 && r < 1.5 && rmin >= 1.5) tWarm = t;
          rmin = min(rmin, r);
          if (r > prevR) near = min(near, prevR);
          prevR = r;
          stepLen = d * w;
          lastD = d;
          t += stepLen;
          if (t > tEnd) break;
        }
      }
    }

    if (s == 0 && hit && rmin >= 1.5) tWarm = t;

    bool same = s > 0 && hit == hitC && (!hit || abs(hitD.y - idC) < 0.5);
    vec4 rgba = same ? colC : colO;
    if (s == 0 || (!same && !haveO)) {
      rgba = vec4(0.0);
      vec3 n = vec3(0.0, 1.0, 0.0);
      vec3 p = ro + rd * t;
      vec3 pf = ro + rd * min(tf, 1e4);

      if (hit) {
        n = calcN(p, hitD.x, max(pxk * t * 0.5, 0.0018 * uScale));
        float ao = calcAO(p, n);
        float ndl = dot(n, uSun);
        float sh = ndl > 0.03 ? softShadow(p + n * 0.012 * uScale, uSun) : 0.0;
        sh = mix(1.0, sh, uShDepth);

        float id = hitD.y;
        vec3 alb = id > 1.5 ? uVisor : uClay;
        vec2 sxz = normalize(uSun.xz + 1e-5);
        float side = dot(n.xz, sxz);
        float rim = pow(1.0 - max(dot(n, -rd), 0.0), 2.8);
        float spec = pow(max(dot(reflect(-uSun, n), -rd), 0.0), 22.0);
        vec3 lit = (uSky + uSkyUp * n.y + uSkySide * max(side, 0.0) + uSkyAway * max(-side, 0.0)) * ao
          + uSunCol * max(ndl, 0.0) * sh;
        vec3 linearCol = alb * lit + vec3(0.14, 0.145, 0.16) * rim * ao + vec3(0.075) * spec * sh;
        vec3 col = pow(max(linearCol, 0.0), vec3(1.0 / 2.2));

        if (id > 1.5 && id < 2.5) {
          vec3 ph = toHead(toBody(uW2S * p));
          float eD = eyeSD(ph.xy);
          float eW = 0.75 * pxk * t / (uScale * kq);
          float eye = 1.0 - smoothstep(-eW, eW, eD);
          float front = smoothstep(0.3, 0.5, ph.z);
          float halo = uGlow * exp(-max(eD, 0.0) * 5.8) * (1.0 - eye);
          col += uEyeCol * halo * 0.48 * front;
          col = mix(col, uEyeCol, eye * front);
        }
        rgba = vec4(col, 1.0);
        if (s == 0) edge = near < 1.5 || dot(n, -rd) < 0.3;
      } else if (tf < 1e8) {
        // Transparent floor contact shadow + subtle active-eye glow pool
        vec3 fs = uW2S * pf;
        float dist = length((fs.xz - vec2(uWalkX, 0.0)) * vec2(0.45, 0.72));
        float shadowAlpha = exp(-dist * dist * 1.9) * 0.65 * clamp(1.0 - uHop * 0.45, 0.25, 1.0);
        float pool = exp(-dist * dist * 0.95) * 0.12;
        vec3 floorCol = uEyeCol * pool;
        float alpha = clamp(shadowAlpha + pool, 0.0, 0.78);
        rgba = vec4(floorCol, alpha);
        if (s == 0) {
          if (tf <= span.y) rmin = min(rmin, mapD(pf) / (pxk * tf));
          edge = rmin < 1.5;
        }
      }

      if (s == 0) {
        colC = rgba;
        hitC = hit;
        idC = hitD.y;
      } else {
        colO = rgba;
        haveO = true;
      }
    }
    acc += rgba;
    cnt += 1.0;
  }

  fragColor = acc / max(cnt, 1.0);
}
`

function compileShader(gl, type, src) {
  const sh = gl.createShader(type)
  if (!sh) return null
  gl.shaderSource(sh, src)
  gl.compileShader(sh)
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    console.warn('KlarixAgent shader error:', gl.getShaderInfoLog(sh))
    gl.deleteShader(sh)
    return null
  }
  return sh
}

function rotX(a, o) {
  const c = Math.cos(a), s = Math.sin(a)
  o[0] = 1; o[1] = 0; o[2] = 0
  o[3] = 0; o[4] = c; o[5] = -s
  o[6] = 0; o[7] = s; o[8] = c
  return o
}

function rotY(a, o) {
  const c = Math.cos(a), s = Math.sin(a)
  o[0] = c; o[1] = 0; o[2] = s
  o[3] = 0; o[4] = 1; o[5] = 0
  o[6] = -s; o[7] = 0; o[8] = c
  return o
}

function rotZ(a, o) {
  const c = Math.cos(a), s = Math.sin(a)
  o[0] = c; o[1] = -s; o[2] = 0
  o[3] = s; o[4] = c; o[5] = 0
  o[6] = 0; o[7] = 0; o[8] = 1
  return o
}

function mul3(a, b, out) {
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      out[r * 3 + c] =
        a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c]
    }
  }
}

function stepSpring(s, target, T, dt) {
  const w = 5.8 / Math.max(T, 0.02)
  let left = dt
  while (left > 0) {
    const h = Math.min(left, 0.004)
    const a = w * w * (target - s.x) - 2 * w * s.v
    s.v += a * h
    s.x += s.v * h
    left -= h
  }
}

const springBusy = (s, target) => Math.abs(s.x - target) > 1e-4 || Math.abs(s.v) > 1e-3

function makeRandom(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function landPose(l) {
  if (l > LAND_S) return { lift: 0, squash: 0, done: true }
  const env = Math.exp(-l * 7) * (1 - l / LAND_S)
  return { lift: 0, squash: 0.16 * env * Math.cos(l * 19), done: false }
}

function hopPose(h, height) {
  if (h < HOP_CROUCH) {
    return { lift: 0, squash: 0.13 * Math.sin((Math.PI / 2) * (h / HOP_CROUCH)), done: false }
  }
  const a = h - HOP_CROUCH
  if (a < HOP_AIR) {
    const u = a / HOP_AIR
    return {
      lift: 4 * height * u * (1 - u),
      squash: -0.09 * (1 - 2 * u) * (1 - 2 * u) + 0.13 * Math.max(0, 1 - a / 0.06),
      done: false
    }
  }
  return landPose(a - HOP_AIR)
}

let triggerExternalHop = () => {}
let wakeLoop = () => {}
let cleanupFn = null

const liveProps = {
  focusSlot: props.focusSlot,
  eyeTone: props.eyeTone
}

watch(
  () => props.focusSlot,
  (val) => {
    liveProps.focusSlot = val
    wakeLoop()
  }
)

watch(
  () => props.eyeTone,
  (val) => {
    liveProps.eyeTone = val
    wakeLoop()
  }
)

watch(
  () => props.hopTick,
  () => {
    triggerExternalHop()
    wakeLoop()
  }
)

onMounted(() => {
  const host = hostRef.value
  const canvas = canvasRef.value
  if (!host || !canvas) return

  let disposed = false
  let raf = 0
  let gl = null
  let program = null
  let buffer = null
  let vao = null
  const uni = {}

  let layoutW = Math.max(1, host.clientWidth)
  let layoutH = Math.max(1, host.clientHeight)
  let needResize = true
  let onScreen = true
  let pageVisible = true
  let reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  let ptrX = 0
  let ptrY = 0
  let ptrNew = false
  let ptrInPage = false
  let ptrSeen = false
  let scrolled = false
  let ptrU = 0.5
  let ptrV = 0.5

  const yaw = { x: 0, v: 0 }
  const pitch = { x: 0, v: 0 }
  const bodyYaw = { x: 0, v: 0 }
  const eyeX = { x: 0, v: 0 }
  const eyeY = { x: 0, v: 0 }

  let tYaw = 0
  let tPitch = 0
  let tEyeX = 0
  let tEyeY = 0
  let clock = 0
  let hopAt = -1
  let joyAt = -1
  let blinkAt = -1
  let nextBlink = 2.0
  let nextGlance = 1.8
  let glanceYaw = 0
  let glancePitch = 0

  let walkX = 0
  let walkV = 0
  let walkGoal = 0
  let gait = 0
  let walkAmt = 0
  let ptrFloorX = 0
  let lastActive = -1e9
  let waveAt = -1
  let waveSide = 1

  const rand = makeRandom(0x7a12)

  const voltRgb = hexToRgb('#CBFF00')
  const alertRgb = hexToRgb('#FF4D4D')
  const curEyeRgb = [...voltRgb]

  const clayRgb = hexToRgb('#303440')
  const visorRgb = hexToRgb('#07080B')

  let lastTick = 0
  let lastDraw = 0
  let dirty = true
  let level = 0
  let slowFor = 0

  const mHead = new Float32Array(9)
  const mBody = new Float32Array(9)
  const mW2S = new Float32Array(9)
  const tmp = new Float32Array(9)
  const tA = new Float32Array(9)
  const tB = new Float32Array(9)
  const range = [0, 0]

  const SCALE = 0.96
  const CAM_DIST = 27.0

  function init() {
    const ctx = canvas.getContext('webgl2', {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false
    })
    if (!ctx) return false
    gl = ctx

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT)
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG)
    if (!vs || !fs) return false

    const prog = gl.createProgram()
    if (!prog) return false
    gl.attachShader(prog, vs)
    gl.attachShader(prog, fs)
    gl.bindAttribLocation(prog, 0, 'aPos')
    gl.linkProgram(prog)
    gl.deleteShader(vs)
    gl.deleteShader(fs)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false

    program = prog
    gl.useProgram(prog)
    gl.clearColor(0, 0, 0, 0)

    vao = gl.createVertexArray()
    gl.bindVertexArray(vao)
    buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)

    const names = [
      'uRes', 'uS', 'uOff', 'uRoll', 'uD', 'uW2S', 'uScale', 'uHop', 'uSq',
      'uBody', 'uHead', 'uEye', 'uBoxMin', 'uBoxMax', 'uSun', 'uSunCol', 'uSky',
      'uSkyUp', 'uSkySide', 'uSkyAway', 'uSoft', 'uAO', 'uShDepth', 'uClay',
      'uVisor', 'uEyeCol', 'uGlow', 'uSamples', 'uWalkX', 'uFeet', 'uArms',
      'uArmExt', 'uBodyBox'
    ]
    for (const n of names) uni[n] = gl.getUniformLocation(prog, n)
    needResize = true
    dirty = true
    return true
  }

  function applySize() {
    if (!gl) return
    const dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP)
    let k = dpr
    const area = layoutW * layoutH * k * k
    if (area > PIXEL_BUDGET) k *= Math.sqrt(PIXEL_BUDGET / area)
    k *= LEVELS[level]
    const w = Math.max(1, Math.round(layoutW * k))
    const h = Math.max(1, Math.round(layoutH * k))
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
      gl.viewport(0, 0, w, h)
    }
    needResize = false
  }

  function setAim(yawRaw, pitchRaw) {
    const maxYaw = 0.72
    const maxPitch = maxYaw * 0.58
    tYaw = maxYaw * Math.tanh(yawRaw / maxYaw)
    tPitch = maxPitch * Math.tanh(pitchRaw / maxPitch)
    tEyeX = 0.72 * EYE_X * Math.tanh(yawRaw / 0.48)
    const py = Math.tanh(pitchRaw / 0.4)
    tEyeY = 0.72 * (py > 0 ? EYE_UP : EYE_DOWN) * py
  }

  function aimAt(u, v) {
    const W = layoutW
    const H = layoutH
    const S = Math.min(H, W / REF_ASPECT)
    const fx = u * W - W / 2
    const fy = H / 2 - v * H
    const qx = (fx / S) * FRAME_UNITS
    const qy = (fy / S) * FRAME_UNITS - ROLL_CY

    ptrFloorX = qx / SCALE
    const len = Math.hypot(qx, qy, CAM_DIST)
    const dx = qx / len
    const dy = qy / len
    const dz = -CAM_DIST / len
    const tt = (LOOK_Z - CAM_DIST) / dz
    const Tx = (dx * tt) / SCALE
    const Ty = (CAM_Y + dy * tt) / SCALE
    const Tz = (CAM_DIST + dz * tt) / SCALE

    const ox = Tx - walkX
    const oy = Ty - HEAD_Y
    const oz = Tz
    const yawRaw = Math.atan2(ox, Math.max(oz, 0.5))
    const pitchRaw = Math.atan2(oy, Math.hypot(ox, oz))
    setAim(yawRaw, pitchRaw)
  }

  function walkRange(out) {
    const W = layoutW
    const H = layoutH
    const S = Math.min(H, W / REF_ASPECT)
    const lo = (((-W / 2) / S) * FRAME_UNITS) / SCALE + WALK_MARGIN
    const hi = (((W / 2) / S) * FRAME_UNITS) / SCALE - WALK_MARGIN
    out[0] = lo > hi ? (lo + hi) / 2 : lo
    out[1] = lo > hi ? (lo + hi) / 2 : hi
  }

  function waveUp(w) {
    const ease = (x) => x * x * (3 - 2 * x)
    if (w < WAVE_UP) return ease(w / WAVE_UP)
    if (w < WAVE_UP + WAVE_HOLD) return 1
    if (w < WAVE_UP + WAVE_HOLD + WAVE_DOWN) {
      return 1 - ease((w - WAVE_UP - WAVE_HOLD) / WAVE_DOWN)
    }
    return 0
  }

  function triggerHopInternal() {
    if (reduceMotion) return
    waveAt = -1
    const h = hopAt >= 0 ? clock - hopAt : 1e9
    if (h > HOP_CROUCH + HOP_AIR) {
      hopAt = clock
    }
    joyAt = clock
    dirty = true
  }

  triggerExternalHop = triggerHopInternal
  wakeLoop = () => {
    // Cancel intro wave immediately if the user hovers a Reel
    if (liveProps.focusSlot >= 0) waveAt = -1
    dirty = true
  }

  function draw(isMovingFast) {
    if (!gl || !program) return
    if (needResize) applySize()
    const W = canvas.width
    const H = canvas.height
    const bs = W / Math.max(1, layoutW)
    const S = Math.min(layoutH, layoutW / REF_ASPECT) * bs

    let lift = 0
    let squash = 0

    if (hopAt >= 0) {
      const hp = hopPose(clock - hopAt, 1.05)
      lift += hp.lift
      squash += hp.squash
      if (hp.done) hopAt = -1
    }

    let joy = 0
    if (joyAt >= 0) {
      const j = clock - joyAt
      joy = j < 0.08 ? j / 0.08 : j < JOY_S ? 1 : Math.max(0, 1 - (j - JOY_S) / 0.14)
      if (j > JOY_S + 0.14) joyAt = -1
    }

    const gs = Math.sin(gait)
    lift += walkAmt * BOB * Math.abs(gs)
    const roll = -walkAmt * WADDLE * gs
    const liftL = walkAmt * STEP_LIFT * Math.max(0, gs)
    const liftR = walkAmt * STEP_LIFT * Math.max(0, -gs)

    let armL = ARM_REST
    let armR = ARM_REST
    let swingL = walkAmt * ARM_SWING * gs
    let swingR = -swingL
    let extL = 0
    let extR = 0

    if (waveAt >= 0) {
      const w = clock - waveAt
      const up = waveUp(w)
      const sway = WAVE_SWAY * up * up * Math.sin((w - WAVE_UP) * Math.PI * 2 * WAVE_HZ)
      const raise = ARM_REST + (WAVE_RAISE - ARM_REST) * up + sway
      if (waveSide > 0) {
        armR = raise
        swingR *= 1 - up
        extR = up
      } else {
        armL = raise
        swingL *= 1 - up
        extL = up
      }
      joy = Math.max(joy, up)
      if (w > WAVE_UP + WAVE_HOLD + WAVE_DOWN) waveAt = -1
    }

    let open = 1
    if (blinkAt >= 0) {
      const b = (clock - blinkAt) / BLINK_S
      if (b >= 1) blinkAt = -1
      else open = 1 - 0.94 * Math.sin(Math.PI * b)
    }

    rotX(0, mW2S)
    for (let i = 0; i < 9; i++) mW2S[i] /= SCALE

    const hy = yaw.x - bodyYaw.x
    mul3(rotY(hy, tA), rotX(-pitch.x, tB), tmp)
    mul3(tmp, rotZ(HEAD_ROLL * hy, tA), mHead)
    mul3(rotY(bodyYaw.x, tA), rotZ(roll, tB), mBody)

    const az = (40 * Math.PI) / 180
    const el = (36 * Math.PI) / 180
    const sunX = Math.sin(az) * Math.cos(el)
    const sunY = Math.sin(el)
    const sunZ = Math.cos(az) * Math.cos(el)

    const g = gl
    g.clear(g.COLOR_BUFFER_BIT)
    g.useProgram(program)
    g.uniform2f(uni.uRes, W, H)
    g.uniform1f(uni.uS, S)
    g.uniform2f(uni.uOff, 0, -0.05 * H)
    g.uniform2f(uni.uRoll, 1, 0)
    g.uniform1f(uni.uD, CAM_DIST)
    g.uniformMatrix3fv(uni.uW2S, false, mW2S)
    g.uniform1f(uni.uScale, SCALE)
    g.uniform1f(uni.uHop, lift)
    const sq = Math.max(-0.3, Math.min(0.4, squash))
    g.uniform2f(uni.uSq, 1 + sq * 0.5, 1 - sq)
    g.uniformMatrix3fv(uni.uBody, false, mBody)
    g.uniformMatrix3fv(uni.uHead, false, mHead)
    g.uniform4f(uni.uEye, eyeX.x, eyeY.x, open, joy)
    g.uniform3f(uni.uBoxMin, walkX - 3.25, -0.05, -2.7)
    g.uniform3f(uni.uBoxMax, walkX + 3.25, 6.55 + lift + Math.max(0, -sq) * 6, 2.7)
    g.uniform3f(uni.uSun, sunX, sunY, sunZ)
    g.uniform3f(uni.uSunCol, SUN[0], SUN[1], SUN[2])
    g.uniform3f(uni.uSky, SKY[0], SKY[1], SKY[2])
    g.uniform3f(uni.uSkyUp, SKY_UP[0], SKY_UP[1], SKY_UP[2])
    g.uniform3f(uni.uSkySide, SKY_SIDE[0], SKY_SIDE[1], SKY_SIDE[2])
    g.uniform3f(uni.uSkyAway, SKY_AWAY[0], SKY_AWAY[1], SKY_AWAY[2])
    g.uniform1f(uni.uSoft, 5.5)
    g.uniform1f(uni.uAO, 1.0)
    g.uniform1f(uni.uShDepth, 0.85)
    g.uniform3f(
      uni.uClay,
      lin(clayRgb[0]) / CLAY_LIN[0],
      lin(clayRgb[1]) / CLAY_LIN[1],
      lin(clayRgb[2]) / CLAY_LIN[2]
    )
    g.uniform3f(
      uni.uVisor,
      lin(visorRgb[0]) / CLAY_LIN[0],
      lin(visorRgb[1]) / CLAY_LIN[1],
      lin(visorRgb[2]) / CLAY_LIN[2]
    )
    g.uniform3f(uni.uEyeCol, curEyeRgb[0], curEyeRgb[1], curEyeRgb[2])
    g.uniform1f(uni.uGlow, 1.1)
    g.uniform1f(uni.uWalkX, walkX)
    g.uniform2f(uni.uFeet, liftL, liftR)
    g.uniform4f(uni.uArms, armL, swingL, armR, swingR)
    g.uniform2f(uni.uArmExt, extL, extR)
    if (extL + extR > 0) g.uniform4f(uni.uBodyBox, 1.48, 3.0, 1.55, 0.9)
    else g.uniform4f(uni.uBodyBox, 1.05, 1.45, 1.12, 0.85)
    g.uniform1i(uni.uSamples, isMovingFast ? 2 : 3)

    g.drawArrays(g.TRIANGLES, 0, 3)
  }

  function loop(now) {
    if (disposed) return
    raf = requestAnimationFrame(loop)

    const tickGap = lastTick ? now - lastTick : 16.7
    lastTick = now
    if (!onScreen || !pageVisible) {
      lastDraw = 0
      return
    }

    const dt = Math.min(tickGap / 1000, 0.05)
    clock += dt

    // Fast eye tone transition (#CBFF00 <-> #FF4D4D)
    const targetEye = liveProps.eyeTone === 'alert' ? alertRgb : voltRgb
    let eyeColorMoving = false
    for (let i = 0; i < 3; i++) {
      const diff = targetEye[i] - curEyeRgb[i]
      if (Math.abs(diff) > 0.002) {
        curEyeRgb[i] += diff * Math.min(1, dt * 16)
        eyeColorMoving = true
      } else {
        curEyeRgb[i] = targetEye[i]
      }
    }

    // Slot-driven targeting when hovering a Reel; otherwise instant cursor tracking
    const slot = liveProps.focusSlot
    if (slot >= 0 && slot <= 2) {
      const slotU = slot === 0 ? 0.165 : slot === 1 ? 0.5 : 0.835
      aimAt(slotU, 0.92)
      lastActive = clock
    } else if ((ptrNew || scrolled) && ptrSeen) {
      const r = host.getBoundingClientRect()
      if (r.width > 0 && r.height > 0) {
        ptrU = (ptrX - r.left) / r.width
        ptrV = (ptrY - r.top) / r.height
        ptrNew = false
      }
      scrolled = false
      if (ptrInPage) {
        aimAt(ptrU, ptrV)
        lastActive = clock
      }
    } else if (ptrInPage && ptrSeen) {
      aimAt(ptrU, ptrV)
      lastActive = clock
    } else if (!reduceMotion) {
      if (clock >= nextGlance) {
        const home = rand() < 0.3
        glanceYaw = home ? 0 : (rand() * 2 - 1) * 0.45
        glancePitch = home ? 0 : (rand() * 0.9 - 0.35) * 0.25
        nextGlance = clock + 1.8 + rand() * 2.2
        setAim(glanceYaw, glancePitch)
      }
    } else {
      setAim(0, 0)
    }

    if (!reduceMotion) {
      walkRange(range)
      let want = walkGoal
      if (slot >= 0 && slot <= 2) {
        want = ptrFloorX
      } else if (ptrInPage && ptrSeen) {
        want = ptrFloorX
      } else if (clock - lastActive > 3.2) {
        want = 0
      }
      want = Math.min(range[1], Math.max(range[0], want))
      const walking = Math.abs(walkV) > 0.05
      if (waveAt >= 0) walkGoal = walkX
      else if (walking || Math.abs(want - walkX) > WALK_START) walkGoal = want
    } else {
      walkGoal = 0
      walkX = 0
      walkV = 0
      walkAmt = 0
    }

    const faceT = tYaw * BODY_SHARE + Math.sign(walkV) * WALK_TURN * walkAmt

    if (!reduceMotion && blinkAt < 0 && clock >= nextBlink) {
      blinkAt = clock
      nextBlink = clock + (rand() < 0.2 ? 0.26 : 2.2 + rand() * 3.0)
    }

    const busy =
      dirty ||
      eyeColorMoving ||
      springBusy(yaw, tYaw) ||
      springBusy(pitch, tPitch) ||
      springBusy(bodyYaw, faceT) ||
      Math.abs(walkGoal - walkX) > 1e-3 ||
      Math.abs(walkV) > 1e-3 ||
      walkAmt > 1e-3 ||
      waveAt >= 0 ||
      springBusy(eyeX, tEyeX) ||
      springBusy(eyeY, tEyeY) ||
      hopAt >= 0 ||
      joyAt >= 0 ||
      blinkAt >= 0

    if (!busy) return

    const sdt = lastDraw ? Math.min((now - lastDraw) / 1000, 0.05) : 1 / 60
    // Tight 75ms spring settle time for crisp, zero-lag tracking
    const T = 0.075
    if (reduceMotion) {
      yaw.x = tYaw; pitch.x = tPitch; bodyYaw.x = faceT
      eyeX.x = tEyeX; eyeY.x = tEyeY
    } else {
      stepSpring(yaw, tYaw, T, sdt)
      stepSpring(pitch, tPitch, T, sdt)
      stepSpring(bodyYaw, faceT, T * 1.25, sdt)
      stepSpring(eyeX, tEyeX, T * 0.4, sdt)
      stepSpring(eyeY, tEyeY, T * 0.4, sdt)

      // High-speed responsive gait that keeps up effortlessly with rapid cursor sweeps
      const vmax = 12.5
      let left = sdt
      while (left > 0) {
        const h = Math.min(left, 0.004)
        const err = walkGoal - walkX
        const vd = Math.max(-vmax, Math.min(vmax, err * 9.5))
        walkV += (vd - walkV) * Math.min(1, h * 22)
        walkX += walkV * h
        gait += (Math.abs(walkV) * h * Math.PI) / STRIDE
        const amt = Math.min(1, Math.abs(walkV) / 0.5)
        walkAmt += (amt - walkAmt) * Math.min(1, h * 14)
        left -= h
      }
      if (Math.abs(walkGoal - walkX) < 0.015 && Math.abs(walkV) < 0.02 && walkAmt < 0.015) {
        walkV = 0
        walkX = walkGoal
        walkAmt = 0
      }
      gait %= Math.PI * 2
    }

    draw(Math.abs(walkV) > 0.35)
    dirty = false

    if (lastDraw && now - lastDraw > 24 && level < LEVELS.length - 1) {
      slowFor += sdt
      if (slowFor > 0.6) {
        level++
        slowFor = 0
        needResize = true
      }
    } else {
      slowFor = 0
    }
    lastDraw = now
  }

  if (!init()) {
    failed.value = true
    return
  }

  // Brief greeting wave only if user hasn't moved the pointer yet
  if (!reduceMotion) {
    setTimeout(() => {
      if (!disposed && !ptrSeen && liveProps.focusSlot < 0 && waveAt < 0) {
        waveAt = clock
        waveSide = 1
        dirty = true
      }
    }, 350)
  }

  const ro = new ResizeObserver((entries) => {
    const e = entries[0]
    if (!e) return
    layoutW = Math.max(1, e.contentRect.width)
    layoutH = Math.max(1, e.contentRect.height)
    needResize = true
    dirty = true
  })
  ro.observe(host)

  const io = new IntersectionObserver(
    (entries) => {
      onScreen = entries[entries.length - 1].isIntersecting
      if (onScreen) dirty = true
    },
    { rootMargin: '64px' }
  )
  io.observe(host)

  const onVisibility = () => {
    pageVisible = document.visibilityState !== 'hidden'
    if (pageVisible) dirty = true
  }
  document.addEventListener('visibilitychange', onVisibility)

  const onWinMove = (e) => {
    // Immediately interrupt idle wave so tracking starts with zero delay
    if (waveAt >= 0) waveAt = -1
    ptrInPage = true
    ptrX = e.clientX
    ptrY = e.clientY
    ptrSeen = true
    ptrNew = true
    dirty = true
  }

  const onDocLeave = (e) => {
    if (!e.relatedTarget) ptrInPage = false
  }

  const onScroll = () => {
    scrolled = true
  }

  const onDown = () => {
    triggerHopInternal()
  }

  window.addEventListener('pointermove', onWinMove, { passive: true })
  document.addEventListener('mouseout', onDocLeave)
  window.addEventListener('scroll', onScroll, { passive: true, capture: true })
  host.addEventListener('pointerdown', onDown)

  raf = requestAnimationFrame(loop)

  cleanupFn = () => {
    disposed = true
    cancelAnimationFrame(raf)
    ro.disconnect()
    io.disconnect()
    document.removeEventListener('visibilitychange', onVisibility)
    window.removeEventListener('pointermove', onWinMove)
    document.removeEventListener('mouseout', onDocLeave)
    window.removeEventListener('scroll', onScroll, { capture: true })
    host.removeEventListener('pointerdown', onDown)
    if (gl) {
      if (buffer) gl.deleteBuffer(buffer)
      if (vao) gl.deleteVertexArray(vao)
      if (program) gl.deleteProgram(program)
    }
  }
})

onUnmounted(() => {
  if (cleanupFn) cleanupFn()
})
</script>

<template>
  <div
    ref="hostRef"
    role="img"
    aria-label="Klarix AI Agent walking and auditing your Instagram Reels"
    class="relative w-full h-full overflow-hidden select-none cursor-pointer bg-transparent"
  >
    <canvas
      ref="canvasRef"
      class="absolute inset-0 w-full h-full block"
      :class="{ hidden: failed }"
    ></canvas>

    <div
      v-if="failed"
      class="w-full h-full flex items-center justify-center klx-mono-label text-obsidian-muted"
    >
      KLARIX AGENT // READY
    </div>
  </div>
</template>