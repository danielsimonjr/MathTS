/**
 * GLSL ES 3.00 fragment-shader kernels for the WebGL2 backend.
 *
 * Flat arrays are packed row-major into a texture of width FLAT_W: element i lives at
 * texel (i % FLAT_W, i / FLAT_W). Matrices are stored with one matrix column per texel
 * column and one matrix row per texel row, so a rows x cols matrix is a cols x rows texture.
 */

const HEADER = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
out vec4 fragColor;
`;

const FLAT_HELPERS = `
uniform int uFlatW;
ivec2 flatCoord(int i) { return ivec2(i % uFlatW, i / uFlatW); }
int flatIndex() { ivec2 p = ivec2(gl_FragCoord.xy); return p.y * uFlatW + p.x; }
`;

/**
 * IEEE helpers, mirroring the WGSL kernels in functions/src/gpu-kernels/elementwise-gpu.ts.
 * GLSL leaves out-of-domain results unspecified, so the guards pin JS semantics.
 * NaN/Inf are built from bit patterns: a literal cannot spell them.
 */
const IEEE = `
float nan_f32() { return uintBitsToFloat(0x7fc00000u); }
float pos_inf() { return uintBitsToFloat(0x7f800000u); }
float neg_inf() { return uintBitsToFloat(0xff800000u); }
float safe_log(float x) {
  if (isnan(x)) { return x; }
  if (x < 0.0) { return nan_f32(); }
  if (x == 0.0) { return neg_inf(); }
  return log(x);
}
float safe_atanh(float x) {
  if (isnan(x)) { return x; }
  if (x > 1.0 || x < -1.0) { return nan_f32(); }
  if (x == 1.0) { return pos_inf(); }
  if (x == -1.0) { return neg_inf(); }
  return 0.5 * log((1.0 + x) / (1.0 - x));
}
float safe_recip(float d) {
  if (d == 0.0) {
    if ((floatBitsToUint(d) & 0x80000000u) != 0u) { return neg_inf(); }
    return pos_inf();
  }
  return 1.0 / d;
}
`;

/** Element-wise unary ops, same set and bodies as the WebGPU chain kernels. */
export const WEBGL2_ELEMENTWISE_BODIES = {
  abs: 'return abs(x);',
  sin: 'return sin(x);',
  cos: 'return cos(x);',
  tan: 'return tan(x);',
  exp: 'return exp(x);',
  atan: 'return atan(x);',
  sinh: 'return sinh(x);',
  tanh: 'return tanh(x);',
  log: 'return safe_log(x);',
  log2: 'return safe_log(x) * 1.4426950408889634;',
  log10: 'return safe_log(x) * 0.4342944819032518;',
  atanh: 'return safe_atanh(x);',
  sec: 'return safe_recip(cos(x));',
  csc: 'return safe_recip(sin(x));',
  cot: 'return safe_recip(tan(x));',
} as const;

/** An element-wise op with a WebGL2 kernel. */
export type WebGL2ElementwiseOp = keyof typeof WEBGL2_ELEMENTWISE_BODIES;

/** Element-wise ops with a WebGL2 kernel. */
export const WEBGL2_ELEMENTWISE_OPS: readonly WebGL2ElementwiseOp[] = Object.keys(
  WEBGL2_ELEMENTWISE_BODIES
) as WebGL2ElementwiseOp[];

/** Whether OP has a WebGL2 kernel. */
export function isWebGL2ElementwiseOp(op: string): op is WebGL2ElementwiseOp {
  return Object.prototype.hasOwnProperty.call(WEBGL2_ELEMENTWISE_BODIES, op);
}

/** Reductions with a WebGL2 kernel. */
export type WebGL2ReduceOp = 'sum' | 'max' | 'min';

/** Binary element-wise matrix ops. */
export type WebGL2BinaryOp = 'add' | 'subtract' | 'multiply' | 'divide';

const BINARY_EXPR: Record<WebGL2BinaryOp, string> = {
  add: 'a + b',
  subtract: 'a - b',
  multiply: 'a * b',
  divide: 'a / b',
};

/** Fragment shader for a unary element-wise op over a flat array. */
export function unaryShader(op: WebGL2ElementwiseOp): string {
  if (!isWebGL2ElementwiseOp(op)) {
    throw new TypeError(`unaryShader: unsupported WebGL2 element-wise op "${String(op)}"`);
  }
  return (
    HEADER +
    FLAT_HELPERS +
    IEEE +
    `
uniform sampler2D uA;
uniform int uN;
float apply(float x) { ` +
    WEBGL2_ELEMENTWISE_BODIES[op] +
    ` }
void main() {
  int i = flatIndex();
  if (i >= uN) { fragColor = vec4(0.0); return; }
  float x = texelFetch(uA, flatCoord(i), 0).r;
  fragColor = vec4(apply(x), 0.0, 0.0, 1.0);
}
`
  );
}

/** Fragment shader for a binary element-wise op over two flat arrays. */
export function binaryShader(op: WebGL2BinaryOp): string {
  if (!Object.prototype.hasOwnProperty.call(BINARY_EXPR, op)) {
    throw new TypeError(`binaryShader: unsupported WebGL2 binary op "${String(op)}"`);
  }
  return (
    HEADER +
    FLAT_HELPERS +
    `
uniform sampler2D uA;
uniform sampler2D uB;
uniform int uN;
void main() {
  int i = flatIndex();
  if (i >= uN) { fragColor = vec4(0.0); return; }
  float a = texelFetch(uA, flatCoord(i), 0).r;
  float b = texelFetch(uB, flatCoord(i), 0).r;
  fragColor = vec4(` +
    BINARY_EXPR[op] +
    `, 0.0, 0.0, 1.0);
}
`
  );
}

/** Fragment shader: out[i] = a[i] * s. */
export const SCALE_SHADER =
  HEADER +
  FLAT_HELPERS +
  `
uniform sampler2D uA;
uniform int uN;
uniform float uScalar;
void main() {
  int i = flatIndex();
  if (i >= uN) { fragColor = vec4(0.0); return; }
  fragColor = vec4(texelFetch(uA, flatCoord(i), 0).r * uScalar, 0.0, 0.0, 1.0);
}
`;

/** Fragment shader: out[c, r] = a[r, c] for an input of uRows x uCols. Output texture is uRows x uCols. */
export const TRANSPOSE_SHADER =
  HEADER +
  `
uniform sampler2D uA;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  fragColor = vec4(texelFetch(uA, ivec2(p.y, p.x), 0).r, 0.0, 0.0, 1.0);
}
`;

/**
 * Fragment shader: C[r, c] = sum_k A[r, k] * B[k, c]. A is uK x uM, B is uN x uK, C is uN x uM.
 */
export const MATMUL_SHADER =
  HEADER +
  `
uniform sampler2D uA;
uniform sampler2D uB;
uniform int uK;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  int c = p.x;
  int r = p.y;
  float acc = 0.0;
  for (int k = 0; k < uK; k++) {
    acc += texelFetch(uA, ivec2(k, r), 0).r * texelFetch(uB, ivec2(c, k), 0).r;
  }
  fragColor = vec4(acc, 0.0, 0.0, 1.0);
}
`;

/**
 * Upload pass for reductions: copies the flat input, writing the reduction identity into
 * padding texels so they never change the result. uIdentity: 0 = 0.0 (sum), 1 = -Inf (max),
 * 2 = +Inf (min).
 */
export const REDUCE_SEED_SHADER =
  HEADER +
  FLAT_HELPERS +
  IEEE +
  `
uniform sampler2D uA;
uniform int uN;
uniform int uIdentity;
void main() {
  int i = flatIndex();
  float v;
  if (i < uN) { v = texelFetch(uA, flatCoord(i), 0).r; }
  else if (uIdentity == 1) { v = neg_inf(); }
  else if (uIdentity == 2) { v = pos_inf(); }
  else { v = 0.0; }
  fragColor = vec4(v, 0.0, 0.0, 1.0);
}
`;

const REDUCE_COMBINE: Record<WebGL2ReduceOp, string> = {
  sum: 'x + y',
  max: 'max(x, y)',
  min: 'min(x, y)',
};

/**
 * One 2x2 reduction pass. Output texel (x, y) combines input texels (2x, 2y), (2x+1, 2y),
 * (2x, 2y+1), (2x+1, 2y+1); a neighbour past the input edge contributes the identity.
 * Summation is pairwise (a tree), like the WebGPU workgroup reduction.
 */
export function reduceShader(op: WebGL2ReduceOp): string {
  if (!Object.prototype.hasOwnProperty.call(REDUCE_COMBINE, op)) {
    throw new TypeError(`reduceShader: unsupported WebGL2 reduce op "${String(op)}"`);
  }
  const identity = op === 'sum' ? '0.0' : op === 'max' ? 'neg_inf()' : 'pos_inf()';
  return (
    HEADER +
    IEEE +
    `
uniform sampler2D uA;
uniform int uInW;
uniform int uInH;
float at(int x, int y) {
  if (x >= uInW || y >= uInH) { return ` +
    identity +
    `; }
  return texelFetch(uA, ivec2(x, y), 0).r;
}
float combine(float x, float y) { return ` +
    REDUCE_COMBINE[op] +
    `; }
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  int x = p.x * 2;
  int y = p.y * 2;
  float top = combine(at(x, y), at(x + 1, y));
  float bottom = combine(at(x, y + 1), at(x + 1, y + 1));
  fragColor = vec4(combine(top, bottom), 0.0, 0.0, 1.0);
}
`
  );
}

/**
 * One Stockham radix-2 pass on RG32F textures, a direct port of the WGSL kernel in
 * functions/src/gpu-kernels/fft-gpu.ts. Texel i of the output is written by the fragment at
 * that texel: it finds which butterfly produces it. uNs doubles from 1 to n/2.
 */
export const FFT_STOCKHAM_SHADER =
  HEADER +
  FLAT_HELPERS +
  `
uniform sampler2D uSrc;
uniform int uN;
uniform int uNs;
uniform int uInverse;
vec2 cmul(vec2 a, vec2 b) { return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }
void main() {
  int o = flatIndex();
  int ns2 = uNs * 2;
  int j = o % ns2;
  int g = o / ns2;
  int p = j % uNs;
  int i = g * uNs + p;
  int halfN = uN / 2;
  vec2 v0 = texelFetch(uSrc, flatCoord(i), 0).rg;
  vec2 v1 = texelFetch(uSrc, flatCoord(i + halfN), 0).rg;
  // -1 forward, +1 inverse: the CPU core's sign convention.
  float sgn = (uInverse == 1) ? 1.0 : -1.0;
  float angle = sgn * 2.0 * 3.14159265358979323846 * float(p) / float(ns2);
  vec2 t = cmul(v1, vec2(cos(angle), sin(angle)));
  vec2 r = (j < uNs) ? (v0 + t) : (v0 - t);
  fragColor = vec4(r, 0.0, 1.0);
}
`;
