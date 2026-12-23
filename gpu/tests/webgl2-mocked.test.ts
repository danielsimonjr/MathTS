/**
 * WebGL2 backend on a mocked WebGL2 implementation (Node).
 *
 * Node has no WebGL2, so these tests install a small software WebGL2 that stores float
 * textures, tracks framebuffers and executes each GLSL kernel on the CPU from the shader
 * source the runtime compiled. That exercises the real runtime paths (context lifecycle,
 * texture pool, uploads, draws, readback, matrix/chain/reduction/FFT orchestration, tier
 * routing) and checks the results against independent CPU references in f32. The browser
 * suites run the same kernels on a real WebGL2 context.
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as W from '../src/webgl/index.js';
import * as A from '../src/webgl/attach.js';
import { stubGlobal, unstubAllGlobals } from './helpers/stub-global.js';

const C = {
  VERTEX_SHADER: 0x8b31,
  FRAGMENT_SHADER: 0x8b30,
  COMPILE_STATUS: 0x8b81,
  LINK_STATUS: 0x8b82,
  TEXTURE_2D: 0x0de1,
  TEXTURE0: 0x84c0,
  FRAMEBUFFER: 0x8d40,
  COLOR_ATTACHMENT0: 0x8ce0,
  FRAMEBUFFER_COMPLETE: 0x8cd5,
  R32F: 0x822e,
  RG32F: 0x8230,
  RED: 0x1903,
  RG: 0x8227,
  RGBA: 0x1908,
  FLOAT: 0x1406,
  TRIANGLES: 0x0004,
  MAX_TEXTURE_SIZE: 0x0d33,
  RENDERER: 0x1f01,
  VENDOR: 0x1f00,
};

interface Tex {
  w: number;
  h: number;
  ch: number;
  data: Float32Array;
}
interface Prog {
  source: string;
  uniforms: Map<string, number>;
}

const ctl = {
  contexts: [] as MockGL[],
  maxTextureSize: 4096,
  colorBufferFloat: true,
  compileOk: true,
  linkOk: true,
  framebufferComplete: true,
  createShaderNull: false,
  createProgramNull: false,
  allocNull: false,
  noDebugInfo: false,
  throwOnGetContext: false,
};

class MockGL {
  lost = false;
  loseCalls = 0;
  current: Prog | null = null;
  fb: { tex: Tex | null } | null = null;
  boundTex: Tex | null = null;
  units: (Tex | null)[] = [];
  activeUnit = 0;
  draws = 0;
  shaders = new Map<object, { type: number; source: string }>();
  programs = new Map<Prog, { vs?: string; fs?: string }>();
  fbs = new Map<object, { tex: Tex | null }>();
  constructor() {
    Object.assign(this, C);
  }

  isContextLost() {
    return this.lost;
  }
  getExtension(name: string) {
    if (name === 'EXT_color_buffer_float') return ctl.colorBufferFloat ? {} : null;
    if (name === 'WEBGL_debug_renderer_info')
      return ctl.noDebugInfo
        ? null
        : { UNMASKED_RENDERER_WEBGL: 0x9246, UNMASKED_VENDOR_WEBGL: 0x9245 };
    if (name === 'WEBGL_lose_context')
      return {
        loseContext: () => {
          this.loseCalls++;
          this.lost = true;
        },
      };
    return null;
  }
  getParameter(p: number) {
    if (p === C.MAX_TEXTURE_SIZE) return ctl.maxTextureSize;
    if (p === 0x9246 || p === C.RENDERER) return 'mock-renderer';
    if (p === 0x9245 || p === C.VENDOR) return 'mock-vendor';
    return 0;
  }
  createShader(type: number) {
    if (ctl.createShaderNull) return null;
    const s = {};
    this.shaders.set(s, { type, source: '' });
    return s;
  }
  shaderSource(s: object, source: string) {
    this.shaders.get(s)!.source = source;
  }
  compileShader() {}
  getShaderParameter() {
    return ctl.compileOk;
  }
  getShaderInfoLog() {
    return ctl.compileOk ? '' : 'mock compile error';
  }
  deleteShader(s: object) {
    this.shaders.delete(s);
  }
  createProgram() {
    if (ctl.createProgramNull) return null;
    const p: Prog = { source: '', uniforms: new Map() };
    this.programs.set(p, {});
    return p;
  }
  attachShader(p: Prog, s: object) {
    const sh = this.shaders.get(s);
    if (!sh) return;
    if (sh.type === C.FRAGMENT_SHADER) this.programs.get(p)!.fs = sh.source;
    else this.programs.get(p)!.vs = sh.source;
  }
  linkProgram(p: Prog) {
    p.source = this.programs.get(p)?.fs ?? '';
  }
  getProgramParameter() {
    return ctl.linkOk;
  }
  getProgramInfoLog() {
    return ctl.linkOk ? '' : 'mock link error';
  }
  deleteProgram(p: Prog) {
    this.programs.delete(p);
  }
  createVertexArray() {
    return {};
  }
  deleteVertexArray() {}
  disable() {}
  createTexture(): Tex | null {
    if (ctl.allocNull) return null;
    return { w: 0, h: 0, ch: 1, data: new Float32Array(0) };
  }
  deleteTexture() {}
  createFramebuffer() {
    const f = { tex: null };
    this.fbs.set(f, f);
    return f;
  }
  deleteFramebuffer(f: object) {
    this.fbs.delete(f);
  }
  bindTexture(_t: number, tex: Tex | null) {
    this.units[this.activeUnit] = tex;
  }
  bound(): Tex | null {
    return this.units[this.activeUnit] ?? null;
  }
  texStorage2D(_t: number, _l: number, internal: number, w: number, h: number) {
    const tex = this.bound()!;
    tex.w = w;
    tex.h = h;
    tex.ch = internal === C.RG32F ? 2 : 1;
    tex.data = new Float32Array(w * h * tex.ch);
  }
  texParameteri() {}
  bindFramebuffer(_t: number, f: { tex: Tex | null } | null) {
    this.fb = f;
  }
  framebufferTexture2D(_t: number, _a: number, _tt: number, tex: Tex) {
    if (this.fb) this.fb.tex = tex;
  }
  checkFramebufferStatus() {
    return ctl.framebufferComplete ? C.FRAMEBUFFER_COMPLETE : 0x8cd6;
  }
  texSubImage2D(
    _t: number,
    _l: number,
    _x: number,
    _y: number,
    w: number,
    h: number,
    format: number,
    _ty: number,
    data: Float32Array
  ) {
    const tex = this.bound()!;
    const ch = format === C.RG ? 2 : 1;
    tex.data.set(data.subarray(0, w * h * ch));
  }
  viewport() {}
  useProgram(p: Prog) {
    this.current = p;
  }
  bindVertexArray() {}
  activeTexture(u: number) {
    this.activeUnit = u - C.TEXTURE0;
  }
  getUniformLocation(_p: Prog, name: string) {
    return { name };
  }
  uniform1i(loc: { name: string }, v: number) {
    this.current?.uniforms.set(loc.name, v);
  }
  uniform1f(loc: { name: string }, v: number) {
    this.current?.uniforms.set(loc.name, v);
  }
  drawArrays() {
    this.draws++;
    const out = this.fb?.tex;
    const p = this.current;
    if (!out || !p) return;
    execute(p, out, (name) => {
      const unit = p.uniforms.get(name) ?? 0;
      return this.units[unit] ?? null;
    });
  }
  readPixels(
    _x: number,
    _y: number,
    w: number,
    h: number,
    _f: number,
    _t: number,
    dst: Float32Array
  ) {
    const tex = this.fb?.tex;
    if (!tex) return;
    for (let i = 0; i < w * h; i++) {
      for (let c = 0; c < 4; c++)
        dst[i * 4 + c] = c < tex.ch ? tex.data[i * tex.ch + c] : c === 3 ? 1 : 0;
    }
  }
}

function texel(t: Tex | null, x: number, y: number, c = 0): number {
  if (!t) return 0;
  return t.data[(y * t.w + x) * t.ch + c];
}

function applyUnary(op: string, x: number): number {
  const f = Math.fround;
  switch (op) {
    case 'abs':
      return Math.abs(x);
    case 'sin':
      return f(Math.sin(x));
    case 'cos':
      return f(Math.cos(x));
    case 'tan':
      return f(Math.tan(x));
    case 'exp':
      return f(Math.exp(x));
    case 'atan':
      return f(Math.atan(x));
    case 'sinh':
      return f(Math.sinh(x));
    case 'tanh':
      return f(Math.tanh(x));
    case 'log':
      return x < 0 ? NaN : f(Math.log(x));
    case 'log2':
      return x < 0 ? NaN : f(Math.log2(x));
    case 'log10':
      return x < 0 ? NaN : f(Math.log10(x));
    case 'atanh':
      return Math.abs(x) > 1 ? NaN : f(Math.atanh(x));
    case 'sec':
      return f(1 / Math.cos(x));
    case 'csc':
      return f(1 / Math.sin(x));
    case 'cot':
      return f(1 / Math.tan(x));
    default:
      throw new Error('unknown unary ' + op);
  }
}

function execute(p: Prog, out: Tex, sampler: (name: string) => Tex | null): void {
  const src = p.source;
  const u = (n: string) => p.uniforms.get(n) ?? 0;
  const W = out.w;
  const H = out.h;
  const flatW = u('uFlatW');
  const put = (x: number, y: number, vals: number[]) => {
    for (let c = 0; c < out.ch; c++) out.data[(y * W + x) * out.ch + c] = Math.fround(vals[c] ?? 0);
  };
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * flatW + x;
      if (src.includes('float apply(float x)')) {
        const op = /float apply\(float x\) \{ return ([a-z_]+)\(/.exec(src)?.[1] ?? '';
        const map: Record<string, string> = {
          safe_log: 'log',
          safe_atanh: 'atanh',
          safe_recip: '',
        };
        let name = map[op] ?? op;
        if (op === 'safe_recip')
          name = src.includes('safe_recip(cos(x))')
            ? 'sec'
            : src.includes('safe_recip(sin(x))')
              ? 'csc'
              : 'cot';
        if (op === 'safe_log')
          name = src.includes('1.4426950408889634')
            ? 'log2'
            : src.includes('0.4342944819032518')
              ? 'log10'
              : 'log';
        if (i >= u('uN')) {
          put(x, y, [0]);
          continue;
        }
        const a = sampler('uA')!;
        put(x, y, [applyUnary(name, texel(a, i % flatW, Math.floor(i / flatW)))]);
      } else if (/fragColor = vec4\(a [-+*/] b/.test(src)) {
        if (i >= u('uN')) {
          put(x, y, [0]);
          continue;
        }
        const A = sampler('uA')!;
        const B = sampler('uB')!;
        const a = texel(A, i % flatW, Math.floor(i / flatW));
        const b = texel(B, i % flatW, Math.floor(i / flatW));
        const o = /vec4\(a ([-+*/]) b/.exec(src)![1];
        put(x, y, [o === '+' ? a + b : o === '-' ? a - b : o === '*' ? a * b : a / b]);
      } else if (src.includes('uScalar')) {
        if (i >= u('uN')) {
          put(x, y, [0]);
          continue;
        }
        const A = sampler('uA')!;
        put(x, y, [texel(A, i % flatW, Math.floor(i / flatW)) * u('uScalar')]);
      } else if (src.includes('ivec2(p.y, p.x)')) {
        put(x, y, [texel(sampler('uA'), y, x)]);
      } else if (src.includes('uniform int uK;')) {
        let acc = 0;
        const A = sampler('uA')!;
        const B = sampler('uB')!;
        for (let k = 0; k < u('uK'); k++)
          acc = Math.fround(acc + Math.fround(texel(A, k, y) * texel(B, x, k)));
        put(x, y, [acc]);
      } else if (src.includes('uIdentity')) {
        const id = u('uIdentity');
        const v =
          i < u('uN')
            ? texel(sampler('uA'), i % flatW, Math.floor(i / flatW))
            : id === 1
              ? -Infinity
              : id === 2
                ? Infinity
                : 0;
        put(x, y, [v]);
      } else if (src.includes('float combine')) {
        const A = sampler('uA')!;
        const inW = u('uInW');
        const inH = u('uInH');
        const isMax = src.includes('max(x, y)');
        const isMin = src.includes('min(x, y)');
        const ident = isMax ? -Infinity : isMin ? Infinity : 0;
        const at = (xx: number, yy: number) => (xx >= inW || yy >= inH ? ident : texel(A, xx, yy));
        const comb = (a: number, b: number) =>
          isMax ? Math.max(a, b) : isMin ? Math.min(a, b) : Math.fround(a + b);
        const xx = x * 2;
        const yy = y * 2;
        put(x, y, [
          comb(comb(at(xx, yy), at(xx + 1, yy)), comb(at(xx, yy + 1), at(xx + 1, yy + 1))),
        ]);
      } else if (src.includes('cmul')) {
        const S = sampler('uSrc')!;
        const n = u('uN');
        const ns = u('uNs');
        const o = i;
        const ns2 = ns * 2;
        const j = o % ns2;
        const g = Math.floor(o / ns2);
        const pp = j % ns;
        const ii = g * ns + pp;
        const half = n / 2;
        const rd = (k: number): [number, number] => [
          texel(S, k % flatW, Math.floor(k / flatW), 0),
          texel(S, k % flatW, Math.floor(k / flatW), 1),
        ];
        const [r0, i0] = rd(ii);
        const [r1, i1] = rd(ii + half);
        const sgn = u('uInverse') === 1 ? 1 : -1;
        const ang = (sgn * 2 * Math.PI * pp) / ns2;
        const cs = Math.fround(Math.cos(ang));
        const sn = Math.fround(Math.sin(ang));
        const tr = Math.fround(Math.fround(r1 * cs) - Math.fround(i1 * sn));
        const ti = Math.fround(Math.fround(r1 * sn) + Math.fround(i1 * cs));
        put(x, y, j < ns ? [r0 + tr, i0 + ti] : [r0 - tr, i0 - ti]);
      } else {
        throw new Error('mock: unknown shader');
      }
    }
  }
}

/** A canvas the WebGL2 runtime accepts (it only calls getContext and the event methods). */
type CanvasLike = ConstructorParameters<typeof W.WebGL2Context>[0] extends infer O
  ? O extends { canvas?: infer Cv }
    ? NonNullable<Cv>
    : never
  : never;

class FakeOffscreenCanvas extends EventTarget {
  constructor(
    readonly width: number,
    readonly height: number
  ) {
    super();
  }
  getContext(kind: string) {
    if (ctl.throwOnGetContext) throw new Error('blocked');
    if (kind !== 'webgl2') return null;
    const gl = new MockGL();
    ctl.contexts.push(gl);
    return gl;
  }
}

function install(): void {
  stubGlobal('OffscreenCanvas', FakeOffscreenCanvas);
  W.resetWebGL2AvailabilityCache();
}

function lastGL(): MockGL {
  return ctl.contexts[ctl.contexts.length - 1];
}

function seeded(n: number, seed: number, scale = 3): Float32Array {
  let s = seed >>> 0;
  return Float32Array.from({ length: n }, () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return Math.fround((s / 4294967296) * 2 * scale - scale);
  });
}

function close(got: ArrayLike<number>, ref: ArrayLike<number>, tol = 1e-3): void {
  expect(got.length).toBe(ref.length);
  for (let i = 0; i < ref.length; i++) {
    if (Number.isNaN(ref[i])) {
      expect(Number.isNaN(got[i])).toBe(true);
      continue;
    }
    expect(Math.abs(got[i] - ref[i])).toBeLessThanOrEqual(tol * Math.max(1, Math.abs(ref[i])));
  }
}

beforeEach(() => {
  ctl.contexts = [];
  ctl.maxTextureSize = 4096;
  ctl.colorBufferFloat = true;
  ctl.compileOk = true;
  ctl.linkOk = true;
  ctl.framebufferComplete = true;
  ctl.createShaderNull = false;
  ctl.createProgramNull = false;
  ctl.allocNull = false;
  ctl.noDebugInfo = false;
  ctl.throwOnGetContext = false;
  install();
});

afterEach(() => {
  W.disposeWebGL2Backend();
  W.setGpuBackendPreference('auto');
  unstubAllGlobals();
  W.resetWebGL2AvailabilityCache();
});

describe('WebGL2 detection with a mocked context', () => {
  it('reports support, sizes and renderer strings', () => {
    const caps = W.detectWebGL2Capabilities();
    expect(caps).toMatchObject({
      supported: true,
      webgl2: true,
      colorBufferFloat: true,
      maxTextureSize: 4096,
    });
    expect(caps.renderer).toBe('mock-renderer');
    expect(caps.vendor).toBe('mock-vendor');
    expect(W.hasWebGL2()).toBe(true);
    // The probe releases its context.
    expect(ctl.contexts[0].loseCalls).toBe(1);
  });

  it('falls back to the plain renderer string without the debug extension', () => {
    ctl.noDebugInfo = true;
    const caps = W.detectWebGL2Capabilities();
    expect(caps.renderer).toBe('mock-renderer');
  });

  it('is unsupported without EXT_color_buffer_float', () => {
    ctl.colorBufferFloat = false;
    const caps = W.detectWebGL2Capabilities();
    expect(caps.webgl2).toBe(true);
    expect(caps.supported).toBe(false);
    expect(W.WebGL2Backend.create()).toBeNull();
  });

  it('treats a throwing getContext as unsupported', () => {
    ctl.throwOnGetContext = true;
    expect(W.hasWebGL2()).toBe(false);
  });

  it('uses a DOM canvas when OffscreenCanvas is missing, and nothing without a document', () => {
    stubGlobal('OffscreenCanvas', undefined);
    stubGlobal('document', { createElement: () => new FakeOffscreenCanvas(1, 1) });
    W.resetWebGL2AvailabilityCache();
    expect(W.hasWebGL2()).toBe(true);
    stubGlobal('document', undefined);
    W.resetWebGL2AvailabilityCache();
    expect(W.detectWebGL2Capabilities().supported).toBe(false);
  });
});

describe('WebGL2Context lifecycle on a mocked context', () => {
  it('initializes, exposes capabilities and is idempotent', () => {
    const ctx = new W.WebGL2Context({ label: 'test' });
    expect(ctx.getCanvas()).toBeNull();
    expect(ctx.initialize()).toBe(true);
    expect(ctx.initialize()).toBe(true);
    expect(ctx.status).toBe('ready');
    expect(ctx.isReady).toBe(true);
    expect(ctx.capabilities?.supported).toBe(true);
    expect(ctx.lastError).toBeNull();
    expect(ctx.maxTextureSize).toBe(4096);
    expect(ctx.getCanvas()).not.toBeNull();
    expect(ctx.getGL()).toBeDefined();
    ctx.dispose();
    expect(ctx.status).toBe('disposed');
    expect(ctx.initialize()).toBe(false);
    expect(() => ctx.getGL()).toThrow(W.WebGL2ContextLostError);
  });

  it('reports unavailable when float rendering is missing', () => {
    ctl.colorBufferFloat = false;
    const ctx = new W.WebGL2Context();
    expect(ctx.initialize()).toBe(false);
    expect(ctx.status).toBe('unavailable');
  });

  it('records shader compile and program link failures as errors', () => {
    ctl.compileOk = false;
    const a = new W.WebGL2Context();
    expect(a.initialize()).toBe(false);
    expect(a.status).toBe('error');
    expect(a.lastError?.message).toContain('shader compile failed');
    ctl.compileOk = true;
    ctl.createShaderNull = true;
    const b = new W.WebGL2Context();
    expect(b.initialize()).toBe(false);
    expect(b.lastError?.message).toContain('createShader failed');
    ctl.createShaderNull = false;
    ctl.linkOk = false;
    const c = new W.WebGL2Context();
    expect(c.initialize()).toBe(true);
    expect(() => c.getProgram('k', 'src')).toThrow(/program link failed/);
    ctl.linkOk = true;
    ctl.createProgramNull = true;
    expect(() => c.getProgram('k2', 'src')).toThrow(/createProgram failed/);
  });

  it('caches programs by key', () => {
    const ctx = new W.WebGL2Context();
    ctx.initialize();
    const p1 = ctx.getProgram('scale', 'x');
    const p2 = ctx.getProgram('scale', 'x');
    expect(p1).toBe(p2);
    expect(ctx.programCount).toBe(1);
  });

  it('lays out flat arrays and rejects oversized textures', () => {
    ctl.maxTextureSize = 8;
    const ctx = new W.WebGL2Context();
    ctx.initialize();
    expect(ctx.layoutFlat(0)).toEqual({ width: 1, height: 1 });
    expect(ctx.layoutFlat(20)).toEqual({ width: 8, height: 3 });
    expect(() => ctx.layoutFlat(65)).toThrow(W.WebGL2UnsupportedError);
    expect(() => ctx.layoutFlat(Number.NaN)).toThrow(RangeError);
    expect(() => ctx.layoutFlat(-1)).toThrow(RangeError);
    expect(() => ctx.layoutFlat(1.5)).toThrow(RangeError);
    expect(() => ctx.acquire(0, 1)).toThrow(W.WebGL2UnsupportedError);
    expect(() => ctx.acquire(9, 1)).toThrow(W.WebGL2UnsupportedError);
    expect(() => ctx.acquire(Number.NaN, 1)).toThrow(W.WebGL2UnsupportedError);
  });

  it('rejects incomplete float framebuffers and failed allocations', () => {
    const ctx = new W.WebGL2Context();
    ctx.initialize();
    ctl.framebufferComplete = false;
    expect(() => ctx.acquire(2, 2)).toThrow(/incomplete/);
    ctl.framebufferComplete = true;
    ctl.allocNull = true;
    expect(() => ctx.acquire(2, 2)).toThrow(/allocation failed/);
  });

  it('pools released targets and validates upload sizes', () => {
    const ctx = new W.WebGL2Context();
    ctx.initialize();
    const t = ctx.acquire(3, 2);
    expect(ctx.getStats()).toEqual({ pooled: 0, inUse: 1, programs: 0 });
    expect(() => ctx.upload(t, new Float32Array(5))).toThrow(RangeError);
    ctx.upload(t, Float32Array.from([1, 2, 3, 4, 5, 6]));
    expect([...ctx.read(t)]).toEqual([1, 2, 3, 4, 5, 6]);
    ctx.release(t);
    ctx.release(t); // not live any more: ignored
    expect(ctx.getStats().pooled).toBe(1);
    const again = ctx.acquire(3, 2);
    expect(again).toBe(t);
    const rg = ctx.acquire(2, 1, 'RG32F');
    ctx.upload(rg, Float32Array.from([1, 2, 3, 4]));
    expect([...ctx.read(rg)]).toEqual([1, 2, 3, 4]);
    ctx.dispose();
  });

  it('caps unused pooled targets and drops the oldest entries', () => {
    const ctx = new W.WebGL2Context({ maxPooledTargets: 3, maxPooledBytes: 1024 * 1024 });
    ctx.initialize();
    for (let i = 1; i <= 8; i++) {
      const target = ctx.acquire(i, 1);
      ctx.release(target);
    }
    expect(ctx.getStats().pooled).toBeLessThanOrEqual(3);
    expect(ctx.getStats().inUse).toBe(0);
    ctx.dispose();
  });

  it('handles context loss and restore through canvas events', () => {
    const canvas = new FakeOffscreenCanvas(1, 1);
    const ctx = new W.WebGL2Context({ canvas: canvas as CanvasLike });
    expect(ctx.initialize()).toBe(true);
    let lost = 0;
    let restored = 0;
    ctx.onContextLost(() => lost++);
    ctx.onContextRestored(() => restored++);
    const gl = lastGL();
    const ev = new Event('webglcontextlost', { cancelable: true });
    canvas.dispatchEvent(ev);
    expect(ev.defaultPrevented).toBe(true);
    expect(lost).toBe(1);
    expect(ctx.status).toBe('lost');
    expect(ctx.isReady).toBe(false);
    gl.lost = false;
    canvas.dispatchEvent(new Event('webglcontextrestored'));
    expect(restored).toBe(1);
    expect(ctx.status).toBe('ready');
    // Restore without float rendering marks the context unavailable.
    canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
    ctl.colorBufferFloat = false;
    canvas.dispatchEvent(new Event('webglcontextrestored'));
    expect(ctx.status).toBe('unavailable');
    ctx.dispose();
  });

  it('marks restore errors', () => {
    const canvas = new FakeOffscreenCanvas(1, 1);
    const ctx = new W.WebGL2Context({ canvas: canvas as CanvasLike });
    ctx.initialize();
    canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
    ctl.compileOk = false;
    canvas.dispatchEvent(new Event('webglcontextrestored'));
    expect(ctx.status).toBe('error');
    expect(ctx.lastError).not.toBeNull();
  });
});

describe('WebGL2Backend kernels on a mocked context', () => {
  let be: W.WebGL2Backend;
  beforeEach(() => {
    be = W.WebGL2Backend.create()!;
    expect(be).not.toBeNull();
  });
  afterEach(() => be.dispose());

  it('add / subtract / multiply / divide match f32 references', () => {
    const rows = 5;
    const cols = 7;
    const a = seeded(rows * cols, 1);
    const b = seeded(rows * cols, 2);
    const ref = (f: (x: number, y: number) => number) =>
      Float32Array.from(a, (x, i) => Math.fround(f(x, b[i])));
    close(
      be.add(a, b, rows, cols),
      ref((x, y) => x + y)
    );
    close(
      be.subtract(a, b, rows, cols),
      ref((x, y) => x - y)
    );
    close(
      be.multiplyElementwise(a, b, rows, cols),
      ref((x, y) => x * y)
    );
    close(
      be.divideElementwise(a, b, rows, cols),
      ref((x, y) => x / y)
    );
    expect(be.add(new Float32Array(0), new Float32Array(0), 0, 3).length).toBe(0);
  });

  it('rejects bad shapes and lengths', () => {
    expect(() => be.add(new Float32Array(2), new Float32Array(2), -1, 2)).toThrow(RangeError);
    expect(() => be.add(new Float32Array(2), new Float32Array(2), 1.5, 2)).toThrow(RangeError);
    expect(() => be.add(new Float32Array(3), new Float32Array(2), 1, 2)).toThrow(RangeError);
    expect(() => be.transpose(new Float32Array(3), 2, 2)).toThrow(RangeError);
    expect(() => be.matmul(new Float32Array(3), new Float32Array(4), 2, 2, 2)).toThrow(RangeError);
    expect(() => be.matmul(new Float32Array(4), new Float32Array(4), -2, 2, 2)).toThrow(RangeError);
  });

  it('scale handles arrays wider than one texture row', () => {
    ctl.maxTextureSize = 4;
    const be2 = W.WebGL2Backend.create()!;
    const a = seeded(10, 3);
    close(
      be2.scale(a, -2),
      Float32Array.from(a, (x) => Math.fround(x * -2))
    );
    expect(be2.scale(new Float32Array(0), 2).length).toBe(0);
    be2.dispose();
  });

  it('transpose matches the CPU transpose', () => {
    const rows = 3;
    const cols = 4;
    const a = seeded(rows * cols, 4);
    const ref = new Float32Array(rows * cols);
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) ref[c * rows + r] = a[r * cols + c];
    close(be.transpose(a, rows, cols), ref);
    expect(be.transpose(new Float32Array(0), 0, 4).length).toBe(0);
  });

  it('matmul matches an f64 reference', () => {
    const M = 3;
    const K = 4;
    const N = 2;
    const a = seeded(M * K, 5);
    const b = seeded(K * N, 6);
    const ref = new Float32Array(M * N);
    for (let i = 0; i < M; i++)
      for (let j = 0; j < N; j++) {
        let s = 0;
        for (let k = 0; k < K; k++) s += a[i * K + k] * b[k * N + j];
        ref[i * N + j] = s;
      }
    close(be.matmul(a, b, M, K, N), ref);
    expect(be.matmul(new Float32Array(0), new Float32Array(4), 0, 2, 2).length).toBe(0);
    expect([...be.matmul(new Float32Array(0), new Float32Array(0), 2, 0, 3)]).toEqual([
      0, 0, 0, 0, 0, 0,
    ]);
  });

  it('every element-wise op matches its CPU oracle, fused chains compose', () => {
    const xs = Float64Array.from({ length: 40 }, (_, i) => 0.05 + (0.9 * (i % 37)) / 37);
    const oracle: Record<string, (x: number) => number> = {
      abs: Math.abs,
      sin: Math.sin,
      cos: Math.cos,
      tan: Math.tan,
      exp: Math.exp,
      atan: Math.atan,
      sinh: Math.sinh,
      tanh: Math.tanh,
      log: Math.log,
      log2: Math.log2,
      log10: Math.log10,
      atanh: Math.atanh,
      sec: (x) => 1 / Math.cos(x),
      csc: (x) => 1 / Math.sin(x),
      cot: (x) => 1 / Math.tan(x),
    };
    for (const op of W.WEBGL2_ELEMENTWISE_OPS) {
      const got = be.elementwiseChain([op], xs)!;
      expect(got, op).not.toBeNull();
      close(got, Float64Array.from(xs, oracle[op]), 2e-3);
    }
    close(
      be.elementwiseChain(['sin', 'exp'], xs)!,
      Float64Array.from(xs, (x) => Math.exp(Math.sin(x))),
      2e-3
    );
    expect(be.elementwiseChain([], xs)).toBeNull();
    expect(be.elementwiseChain(['expm1'], xs)).toBeNull();
    expect(be.elementwiseChain(['sin'], new Float32Array(0))!.length).toBe(0);
  });

  it('pins log/atanh domain semantics', () => {
    const got = be.elementwiseChain(['log'], Float32Array.from([-1, 0.5]))!;
    expect(Number.isNaN(got[0])).toBe(true);
    expect(got[1]).toBeCloseTo(Math.log(0.5), 5);
    const at = be.elementwiseChain(['atanh'], Float32Array.from([2, 0.25]))!;
    expect(Number.isNaN(at[0])).toBe(true);
  });

  it('reductions match CPU over sizes that exercise padding', () => {
    for (const n of [1, 2, 3, 7, 16, 37, 100]) {
      const xs = seeded(n, n + 10);
      const sum = xs.reduce((s, x) => s + x, 0);
      expect(Math.abs(be.reduce(xs, 'sum') - sum)).toBeLessThanOrEqual(
        1e-3 * Math.max(1, Math.abs(sum))
      );
      expect(be.reduce(xs, 'max')).toBe(Math.max(...xs));
      expect(be.reduce(xs, 'min')).toBe(Math.min(...xs));
    }
    const neg = Float32Array.from([-5, -2, -9]);
    expect(be.reduce(neg, 'max')).toBe(-2);
    const pos = Float32Array.from([5, 2, 9]);
    expect(be.reduce(pos, 'min')).toBe(2);
    expect(be.reduce(new Float32Array(0), 'sum')).toBe(0);
    expect(be.reduce(new Float32Array(0), 'max')).toBe(-Infinity);
    expect(be.reduce(new Float32Array(0), 'min')).toBe(Infinity);
    expect(() => be.reduce(new Float32Array([1]), 'toString' as W.WebGL2ReduceOp)).toThrow(
      TypeError
    );
  });

  it('chain + reduce applies the chain first and declines bad input', () => {
    const xs = seeded(30, 8).map((x) => Math.abs(x) + 0.1);
    const ref = xs.reduce((s, x) => s + Math.sin(x), 0);
    expect(Math.abs(be.elementwiseChainReduce(['sin'], xs, 'sum')! - ref)).toBeLessThan(1e-3 * 30);
    expect(be.elementwiseChainReduce(['sin'], xs, 'avg' as W.WebGL2ReduceOp)).toBeNull();
    expect(be.elementwiseChainReduce([], xs, 'sum')).toBeNull();
    expect(be.elementwiseChainReduce(['nope'], xs, 'sum')).toBeNull();
  });

  it('FFT matches a direct DFT and round-trips', () => {
    for (const n of [1, 2, 8, 64]) {
      const re = seeded(n, n + 1);
      const im = seeded(n, n + 2);
      const refRe = new Float64Array(n);
      const refIm = new Float64Array(n);
      for (let k = 0; k < n; k++)
        for (let t = 0; t < n; t++) {
          const ang = (-2 * Math.PI * k * t) / n;
          refRe[k] += re[t] * Math.cos(ang) - im[t] * Math.sin(ang);
          refIm[k] += re[t] * Math.sin(ang) + im[t] * Math.cos(ang);
        }
      const peak = Math.max(1, ...refRe.map(Math.abs), ...refIm.map(Math.abs));
      const got = be.fft(re, im)!;
      for (let k = 0; k < n; k++) {
        expect(Math.abs(got.real[k] - refRe[k]) / peak).toBeLessThan(2e-3);
        expect(Math.abs(got.imag[k] - refIm[k]) / peak).toBeLessThan(2e-3);
      }
      const back = be.fft(got.real, got.imag, true)!;
      close(back.real, re, 2e-3);
      close(back.imag, im, 2e-3);
    }
    expect(be.fft(new Float32Array(3), new Float32Array(3))).toBeNull();
    expect(be.fft(new Float32Array(4), new Float32Array(2))).toBeNull();
    expect(be.fft(new Float32Array(0), new Float32Array(0))).toBeNull();
  });

  it('reuses pooled targets and reports stats', () => {
    const a = seeded(64, 9);
    be.scale(a, 2);
    const before = be.getStats();
    for (let i = 0; i < 5; i++) be.scale(a, 2);
    expect(be.getStats().pooled).toBe(before.pooled);
    expect(be.getStats().inUse).toBe(0);
  });

  it('shared backend is reused and recreated after disposal', () => {
    const s1 = W.getWebGL2Backend();
    expect(s1).not.toBeNull();
    expect(W.getWebGL2Backend()).toBe(s1);
    W.disposeWebGL2Backend();
    const s2 = W.getWebGL2Backend();
    expect(s2).not.toBe(s1);
  });

  it('ops throw after disposal and best-effort ops return null', () => {
    be.dispose();
    expect(be.isReady).toBe(false);
    expect(() => be.scale(new Float32Array(2), 1)).toThrow(W.WebGL2ContextLostError);
    expect(be.elementwiseChain(['sin'], new Float32Array(2))).toBeNull();
  });
});

describe('WebGL2 tier routing on a mocked context', () => {
  const kindOf = (x: object): unknown => (x as { kind?: unknown }).kind;
  const readyOf = (x: object): unknown => (x as { isReady?: unknown }).isReady;

  function host(webgpuOk: boolean, status = 'unsupported') {
    const h = {
      _status: 'uninitialized',
      _lastError: null as Error | null,
      calls: 0,
      async _initializeOnce() {
        h.calls++;
        h._status = webgpuOk ? 'ready' : status;
        return webgpuOk;
      },
      async add(..._args: unknown[]) {
        return new Float32Array([-1]);
      },
      async matmul(..._args: unknown[]) {
        return new Float32Array([-1]);
      },
      async transpose(..._args: unknown[]) {
        return new Float32Array([-1]);
      },
      async scale(..._args: unknown[]) {
        return new Float32Array([-1]);
      },
    };
    // Like matrix's GPUBackend: the prototype reports 'webgpu' once ready.
    Object.setPrototypeOf(h, {
      get kind() {
        return h._status === 'ready' ? 'webgpu' : null;
      },
    });
    return h;
  }

  it('auto keeps WebGPU when it initializes', async () => {
    const h = host(true);
    expect(await A.initializeMatrix(h, {})).toBe(true);
    expect(kindOf(h)).toBe('webgpu');
  });

  it('auto falls back to WebGL2 when WebGPU is unsupported, and WebGL2 ops run', async () => {
    const h = host(false);
    expect(await A.initializeMatrix(h, {})).toBe(true);
    expect(h._status).toBe('ready');
    expect(kindOf(h)).toBe('webgl2');
    expect(readyOf(h)).toBe(true);
    const a = Float32Array.from([1, 2, 3, 4]);
    close(await h.add(a, a, 2, 2), Float32Array.from([2, 4, 6, 8]));
    close(await h.scale(a, 3), Float32Array.from([3, 6, 9, 12]));
    close(await h.transpose(a, 2, 2), Float32Array.from([1, 3, 2, 4]));
    close(await h.matmul(a, a, 2, 2, 2), Float32Array.from([7, 10, 15, 22]));
    // Re-initializing restores the prototype ops.
    const h2 = host(true);
    await A.initializeMatrix(h2, { backend: 'webgl2' });
    expect(kindOf(h2)).toBe('webgl2');
    expect(await A.initializeMatrix(h2, { backend: 'webgpu' })).toBe(true);
    expect(kindOf(h2)).toBe('webgpu');
    expect(Object.hasOwn(h2, 'kind')).toBe(false);
    expect(Object.hasOwn(h2, 'add')).toBe(false);
  });

  it('named tiers never switch, cpu declines, WebGPU errors do not fall back', async () => {
    const a = host(false);
    expect(await A.initializeMatrix(a, { backend: 'webgpu' })).toBe(false);
    const b = host(true);
    expect(await A.initializeMatrix(b, { backend: 'webgl2' })).toBe(true);
    expect(b.calls).toBe(0);
    const c = host(true);
    expect(await A.initializeMatrix(c, { backend: 'cpu' })).toBe(false);
    expect(c._status).toBe('unsupported');
    const d = host(false, 'error');
    expect(await A.initializeMatrix(d, {})).toBe(false);
    W.setGpuBackendPreference('cpu');
    const e = host(true);
    expect(await A.initializeMatrix(e, {})).toBe(false);
  });

  it('attachMatrix fails when WebGL2 is unavailable', () => {
    ctl.colorBufferFloat = false;
    W.resetWebGL2AvailabilityCache();
    expect(A.attachMatrix(host(false))).toBe(false);
  });

  it('functions fallback: WebGPU first, then WebGL2, honouring preferences', async () => {
    const xs = Float64Array.from([0.1, 0.2, 0.3]);
    const chain = A.withWebGL2Fallback<unknown[], Float32Array>(
      async () => new Float32Array([9, 9, 9]),
      (be: W.WebGL2Backend, ...rest: unknown[]) =>
        A.chainOnWebGL2(
          be,
          rest[0] as Parameters<typeof A.chainOnWebGL2>[1],
          rest[1] as Parameters<typeof A.chainOnWebGL2>[2]
        )
    );
    expect([...(await chain(['sin'], xs))!]).toEqual([9, 9, 9]);
    const miss = A.withWebGL2Fallback<unknown[], Float32Array>(
      async () => null,
      (be: W.WebGL2Backend, ...rest: unknown[]) =>
        A.chainOnWebGL2(
          be,
          rest[0] as Parameters<typeof A.chainOnWebGL2>[1],
          rest[1] as Parameters<typeof A.chainOnWebGL2>[2]
        )
    );
    close((await miss(['sin'], xs))!, Float64Array.from(xs, Math.sin));
    close((await miss(['sin'], xs, { backend: 'webgl2' }))!, Float64Array.from(xs, Math.sin));
    expect(await miss(['sin'], xs, { backend: 'cpu' })).toBeNull();
    expect(await miss(['sin'], xs, { backend: 'webgpu' })).toBeNull();
    const throwing = A.withWebGL2Fallback<unknown[], Float32Array>(
      async () => null,
      () => {
        throw new Error('boom');
      }
    );
    expect(await throwing(['sin'], xs)).toBeNull();
    W.setGpuBackendPreference('cpu');
    expect(await miss(['sin'], xs)).toBeNull();
  });

  it('chain reduce and FFT helpers run on the backend', () => {
    const be = W.getWebGL2Backend()!;
    const xs = Float64Array.from([1, 2, 3, 4]);
    expect(A.chainReduceOnWebGL2(be, [], xs, 'sum')).toBeNull();
    expect(A.chainReduceOnWebGL2(be, ['abs'], Float64Array.from([-1, -2]), 'sum')).toBe(3);
    const f = A.fftOnWebGL2(be, Float64Array.from([1, 0, 0, 0]), new Float64Array(4), false)!;
    close(f.real, [1, 1, 1, 1]);
    expect(f.real).toBeInstanceOf(Float64Array);
    expect(A.fftOnWebGL2(be, new Float64Array(3), new Float64Array(3), false)).toBeNull();
  });

  it('selection reports webgl2 when only WebGL2 exists', async () => {
    expect(await W.resolveGpuBackend()).toBe('webgl2');
    expect(await W.availableGpuBackends()).toEqual(['webgl2', 'cpu']);
    expect(await W.resolveGpuBackend({ prefer: 'webgl2' })).toBe('webgl2');
    expect(await W.resolveGpuBackend({ probeAdapter: false })).toBe('webgl2');
  });
});
