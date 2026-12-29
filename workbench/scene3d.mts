/**
 * Interactive 2D/3D Scientific Visualization Pipeline built on FourJS.
 *
 * Implements §9.2 of the MathTS Scientific Workbench Specification:
 * - Backend negotiation: WebGPU -> WebGL2 -> Canvas2D -> SVG
 * - Structured declarative scene specs (never executes arbitrary JS strings)
 * - Fast TypedArray geometry builders for surfaces, parametric surfaces,
 *   3D curves/geodesics, vector fields, tensor glyphs, and Minkowski spacetime
 * - Interactive browser viewport with orbit/pan/zoom camera controls
 * - Headless SVG vector rendering via FourJS scene projection
 */
import type { BufferGeometry, GeometryIndexArray } from '@danielsimonjr/fourjs-geometry';
import type { Material } from '@danielsimonjr/fourjs-materials';
import type { Renderable, Renderer } from '@danielsimonjr/fourjs-render';
import type { PerspectiveCamera, Scene } from '@danielsimonjr/fourjs-scene';
import {
  fourGeometry,
  fourMaterials,
  fourMath,
  fourRender,
  fourRenderCanvasAsync,
  fourRenderSvg,
  fourRenderSvgAsync,
  fourRenderWebglAsync,
  fourRenderWebgpuAsync,
  fourScene,
} from './fourjs-loader.mjs';

export type RenderBackend = 'webgpu' | 'webgl' | 'canvas' | 'svg';

export type ScientificColormap = 'viridis' | 'plasma' | 'coolwarm' | 'grayscale';

export type Vec3Tuple = readonly [number, number, number];

export interface NegotiateBackendOptions {
  readonly preferred?: RenderBackend;
}

export interface NegotiatedBackend {
  readonly backend: RenderBackend;
  readonly reason: string;
  readonly supported: readonly RenderBackend[];
}

export interface CameraSpec {
  readonly position?: Vec3Tuple;
  readonly target?: Vec3Tuple;
  /** Vertical field of view in degrees (default 45). */
  readonly fov?: number;
}

export interface Scene3DBaseSpec {
  readonly title?: string;
  readonly axes?: boolean;
  readonly grid?: boolean;
  readonly camera?: CameraSpec;
  readonly background?: string | readonly [number, number, number, number];
}

export interface SurfaceSceneSpec extends Scene3DBaseSpec {
  readonly kind: 'surface';
  readonly x: readonly number[];
  readonly y: readonly number[];
  /** Height values z(x, y): either z[iy][ix] 2D array or row-major flat TypedArray. */
  readonly z: readonly (readonly number[])[] | Float64Array | Float32Array;
  readonly colormap?: ScientificColormap;
  readonly wireframe?: boolean;
}

export interface ParametricSceneSpec extends Scene3DBaseSpec {
  readonly kind: 'parametric';
  readonly x: readonly (readonly number[])[] | Float64Array | Float32Array;
  readonly y: readonly (readonly number[])[] | Float64Array | Float32Array;
  readonly z: readonly (readonly number[])[] | Float64Array | Float32Array;
  readonly uSteps?: number;
  readonly vSteps?: number;
  readonly colormap?: ScientificColormap;
  readonly wireframe?: boolean;
}

export interface Curve3DSceneSpec extends Scene3DBaseSpec {
  readonly kind: 'curve3d';
  readonly points: readonly Vec3Tuple[] | Float64Array | Float32Array;
  /** Tube radius (> 0 builds a 3D tube mesh; 0 or omitted builds a polyline). */
  readonly radius?: number;
  readonly radialSegments?: number;
  readonly color?: string | Vec3Tuple;
  readonly colormap?: ScientificColormap;
  readonly closed?: boolean;
}

export interface VectorFieldSceneSpec extends Scene3DBaseSpec {
  readonly kind: 'vectorField';
  readonly origins: readonly Vec3Tuple[] | Float64Array | Float32Array;
  readonly directions: readonly Vec3Tuple[] | Float64Array | Float32Array;
  readonly scale?: number;
  readonly headLengthRatio?: number;
  readonly shaftRadius?: number;
  readonly headRadius?: number;
  readonly colormap?: ScientificColormap;
  readonly colorByMagnitude?: boolean;
}

export interface TensorGlyphSceneSpec extends Scene3DBaseSpec {
  readonly kind: 'tensorGlyph';
  readonly centers: readonly Vec3Tuple[] | Float64Array | Float32Array;
  /** Symmetric 3x3 tensors: 9-element row-major or 6-element [xx, yy, zz, xy, xz, yz]. */
  readonly tensors: readonly (readonly number[])[];
  readonly scale?: number;
  readonly segments?: number;
  readonly colormap?: ScientificColormap;
  readonly showPrincipalAxes?: boolean;
}

export interface SpacetimeWorldline {
  readonly name?: string;
  /** Points as [x, t, z] in Minkowski space (Y is c*t, XZ is space). */
  readonly points: readonly Vec3Tuple[] | Float64Array | Float32Array;
  readonly color?: string | Vec3Tuple;
  readonly radius?: number;
}

export interface SpacetimeSceneSpec extends Scene3DBaseSpec {
  readonly kind: 'spacetime';
  readonly tMin?: number;
  readonly tMax?: number;
  readonly c?: number;
  readonly radialSegments?: number;
  readonly worldlines?: readonly SpacetimeWorldline[];
  readonly showLightCone?: boolean;
  readonly colormap?: ScientificColormap;
}

export type Scene3DSpec =
  | SurfaceSceneSpec
  | ParametricSceneSpec
  | Curve3DSceneSpec
  | VectorFieldSceneSpec
  | TensorGlyphSceneSpec
  | SpacetimeSceneSpec;

export interface SceneBounds {
  readonly min: [number, number, number];
  readonly max: [number, number, number];
  readonly center: [number, number, number];
  readonly radius: number;
}

export interface SceneBuildStats {
  readonly vertices: number;
  readonly triangles: number;
  readonly lines: number;
  readonly buildMs: number;
}

export type SceneMeshKind =
  'surface' | 'wireframe' | 'curve' | 'vectors' | 'glyph' | 'spacetime' | 'axes' | 'grid';

export interface SceneMeshRecord {
  readonly name: string;
  readonly mesh: Renderable<Material>;
  readonly geometry: BufferGeometry;
  readonly material: Material;
  readonly kind: SceneMeshKind;
}

export interface BuiltScientificScene {
  readonly spec: Scene3DSpec;
  readonly scene: Scene;
  readonly camera: PerspectiveCamera;
  readonly target: [number, number, number];
  readonly meshes: readonly SceneMeshRecord[];
  readonly stats: SceneBuildStats;
  readonly bounds: SceneBounds;
  readonly background: [number, number, number, number];
  dispose(): void;
}

export interface RenderSvgOptions {
  readonly width?: number;
  readonly height?: number;
}

export interface CameraState {
  readonly position: [number, number, number];
  readonly target: [number, number, number];
  /** Vertical field of view in degrees. */
  readonly fov: number;
}

export interface MountViewportOptions {
  readonly preferred?: RenderBackend;
  readonly width?: number;
  readonly height?: number;
  readonly showBadge?: boolean;
}

export interface SceneViewportHandle {
  readonly backend: RenderBackend;
  readonly built: BuiltScientificScene;
  renderFrame(): void;
  updateSpec(nextSpec: Scene3DSpec): void;
  getCameraState(): CameraState;
  resetCamera(): void;
  resize(width: number, height: number): void;
  dispose(): void;
}

// ---------------------------------------------------------------------------
// Backend Negotiation (§9.2: WebGPU -> WebGL -> Canvas2D -> SVG)
// ---------------------------------------------------------------------------

const BACKEND_PRIORITY: readonly RenderBackend[] = ['webgpu', 'webgl', 'canvas', 'svg'];

async function probeBackend(backend: RenderBackend): Promise<boolean> {
  switch (backend) {
    case 'webgpu': {
      if (typeof navigator === 'undefined' || !('gpu' in navigator)) return false;
      try {
        const { isWebgpuSupported, probeWebgpuAdapter } = await fourRenderWebgpuAsync();
        if (!isWebgpuSupported()) return false;
        return await probeWebgpuAdapter();
      } catch {
        return false;
      }
    }
    case 'webgl': {
      if (typeof document === 'undefined') return false;
      try {
        const { isWebgl2Supported, probeWebgl2Context } = await fourRenderWebglAsync();
        if (!isWebgl2Supported()) return false;
        return probeWebgl2Context();
      } catch {
        return false;
      }
    }
    case 'canvas': {
      if (typeof document === 'undefined') return false;
      try {
        const { isCanvas2dSupported } = await fourRenderCanvasAsync();
        return isCanvas2dSupported();
      } catch {
        return false;
      }
    }
    case 'svg':
      // SVG projection always works (DOM SVG or headless vector serializer).
      return true;
  }
}

/**
 * Probe rendering backends in priority order: webgpu -> webgl -> canvas -> svg.
 * Always falls back safely to 'svg' in headless/Node/SwiftShader environments.
 */
export async function negotiateBackend(
  preferredOrOptions?: RenderBackend | NegotiateBackendOptions
): Promise<NegotiatedBackend> {
  const preferred =
    typeof preferredOrOptions === 'string' ? preferredOrOptions : preferredOrOptions?.preferred;

  const supported: RenderBackend[] = [];
  for (const candidate of BACKEND_PRIORITY) {
    if (await probeBackend(candidate)) supported.push(candidate);
  }

  if (preferred) {
    if (supported.includes(preferred)) {
      return {
        backend: preferred,
        reason: `Selected preferred backend "${preferred}"`,
        supported,
      };
    }
    const fallback = supported[0] ?? 'svg';
    return {
      backend: fallback,
      reason: `Preferred backend "${preferred}" unavailable; fell back to "${fallback}"`,
      supported,
    };
  }

  const chosen = supported[0] ?? 'svg';
  return {
    backend: chosen,
    reason: `Negotiated highest-priority backend "${chosen}"`,
    supported,
  };
}

// ---------------------------------------------------------------------------
// Scientific Colormaps (sRGB stops decoded to clamped linear [0, 1] RGBA)
// ---------------------------------------------------------------------------

type ColorStop = readonly [number, number, number];

const COLORMAPS: Record<ScientificColormap, readonly ColorStop[]> = {
  viridis: [
    [0.267, 0.005, 0.329],
    [0.283, 0.141, 0.458],
    [0.254, 0.265, 0.53],
    [0.207, 0.372, 0.553],
    [0.164, 0.471, 0.558],
    [0.128, 0.567, 0.551],
    [0.135, 0.659, 0.518],
    [0.267, 0.749, 0.441],
    [0.478, 0.821, 0.318],
    [0.741, 0.873, 0.15],
    [0.993, 0.906, 0.144],
  ],
  plasma: [
    [0.05, 0.03, 0.528],
    [0.255, 0.014, 0.615],
    [0.417, 0.001, 0.658],
    [0.562, 0.052, 0.644],
    [0.693, 0.165, 0.565],
    [0.798, 0.28, 0.47],
    [0.881, 0.393, 0.383],
    [0.949, 0.518, 0.296],
    [0.988, 0.652, 0.211],
    [0.988, 0.809, 0.145],
    [0.94, 0.975, 0.131],
  ],
  coolwarm: [
    [0.23, 0.299, 0.754],
    [0.384, 0.506, 0.918],
    [0.553, 0.686, 0.996],
    [0.722, 0.816, 0.98],
    [0.865, 0.865, 0.865],
    [0.957, 0.769, 0.678],
    [0.957, 0.596, 0.475],
    [0.867, 0.373, 0.294],
    [0.706, 0.016, 0.15],
  ],
  grayscale: [
    [0.08, 0.08, 0.1],
    [0.5, 0.5, 0.52],
    [0.96, 0.96, 0.97],
  ],
};

function srgbChannelToLinear(c: number): number {
  const clamped = c < 0 ? 0 : c > 1 ? 1 : c;
  return clamped <= 0.04045 ? clamped / 12.92 : ((clamped + 0.055) / 1.055) ** 2.4;
}

const COLORMAP_LUT_STEPS = 1024;
const colormapLutCache = new Map<ScientificColormap, Float32Array>();

function getColormapLut(colormap: ScientificColormap): Float32Array {
  const key: ScientificColormap = colormap in COLORMAPS ? colormap : 'viridis';
  let lut = colormapLutCache.get(key);
  if (lut) return lut;
  const stops = COLORMAPS[key];
  const lastStop = stops.length - 1;
  lut = new Float32Array((COLORMAP_LUT_STEPS + 1) * 3);
  for (let i = 0; i <= COLORMAP_LUT_STEPS; i++) {
    const scaled = (i / COLORMAP_LUT_STEPS) * lastStop;
    const i0 = Math.floor(scaled);
    const i1 = i0 + 1 < stops.length ? i0 + 1 : i0;
    const frac = scaled - i0;
    const a = stops[i0];
    const b = stops[i1];
    const r = srgbChannelToLinear(a[0] + (b[0] - a[0]) * frac);
    const g = srgbChannelToLinear(a[1] + (b[1] - a[1]) * frac);
    const bl = srgbChannelToLinear(a[2] + (b[2] - a[2]) * frac);
    const o = i * 3;
    lut[o] = r < 0 ? 0 : r > 1 ? 1 : r;
    lut[o + 1] = g < 0 ? 0 : g > 1 ? 1 : g;
    lut[o + 2] = bl < 0 ? 0 : bl > 1 ? 1 : bl;
  }
  colormapLutCache.set(key, lut);
  return lut;
}

/** Write linear RGBA [0, 1] directly into a Float32Array at offset (zero allocation). */
export function writeColormapRgba(
  colormap: ScientificColormap,
  t: number,
  out: Float32Array,
  offset: number,
  alpha = 1
): void {
  const lut = getColormapLut(colormap);
  const clamped = !Number.isFinite(t) ? 0 : t < 0 ? 0 : t > 1 ? 1 : t;
  const idx = Math.round(clamped * COLORMAP_LUT_STEPS) * 3;
  out[offset] = lut[idx];
  out[offset + 1] = lut[idx + 1];
  out[offset + 2] = lut[idx + 2];
  out[offset + 3] = alpha < 0 ? 0 : alpha > 1 ? 1 : alpha;
}

function resolveColorRgba(
  input: string | Vec3Tuple | readonly [number, number, number, number] | undefined,
  fallback: readonly [number, number, number, number]
): [number, number, number, number] {
  if (!input) return [fallback[0], fallback[1], fallback[2], fallback[3]];
  if (typeof input === 'string') {
    const out: [number, number, number, number] = [0, 0, 0, 1];
    try {
      const { parseColor, srgbToLinearRGBA } = fourMath();
      srgbToLinearRGBA(parseColor(input), out);
      return [clamp01(out[0]), clamp01(out[1]), clamp01(out[2]), clamp01(out[3])];
    } catch {
      return [fallback[0], fallback[1], fallback[2], fallback[3]];
    }
  }
  const a = input.length === 4 ? input[3] : 1;
  return [clamp01(input[0]), clamp01(input[1]), clamp01(input[2]), clamp01(a)];
}

function clamp01(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return value > 1 ? 1 : value;
}

// ---------------------------------------------------------------------------
// Low-level TypedArray Geometry Helpers
// ---------------------------------------------------------------------------

function makeIndexArray(length: number, vertexCount: number): GeometryIndexArray {
  return vertexCount < 65_535 ? new Uint16Array(length) : new Uint32Array(length);
}

/**
 * Compute smooth area-weighted vertex normals and guarantee every normal has unit length
 * (required by glTF 2.0 export and FourJS shading).
 */
function computeUnitVertexNormals(
  positions: Float32Array,
  indices?: GeometryIndexArray
): Float32Array {
  const vertexCount = positions.length / 3;
  const normals = new Float32Array(positions.length);
  const triCount = indices ? indices.length / 3 : vertexCount / 3;

  for (let t = 0; t < triCount; t++) {
    const i0 = indices ? indices[t * 3] : t * 3;
    const i1 = indices ? indices[t * 3 + 1] : t * 3 + 1;
    const i2 = indices ? indices[t * 3 + 2] : t * 3 + 2;

    const p0 = i0 * 3;
    const p1 = i1 * 3;
    const p2 = i2 * 3;

    const ax = positions[p1] - positions[p0];
    const ay = positions[p1 + 1] - positions[p0 + 1];
    const az = positions[p1 + 2] - positions[p0 + 2];

    const bx = positions[p2] - positions[p0];
    const by = positions[p2 + 1] - positions[p0 + 1];
    const bz = positions[p2 + 2] - positions[p0 + 2];

    const nx = ay * bz - az * by;
    const ny = az * bx - ax * bz;
    const nz = ax * by - ay * bx;

    normals[p0] += nx;
    normals[p0 + 1] += ny;
    normals[p0 + 2] += nz;

    normals[p1] += nx;
    normals[p1 + 1] += ny;
    normals[p1 + 2] += nz;

    normals[p2] += nx;
    normals[p2 + 1] += ny;
    normals[p2 + 2] += nz;
  }

  for (let i = 0; i < vertexCount; i++) {
    const o = i * 3;
    const nx = normals[o];
    const ny = normals[o + 1];
    const nz = normals[o + 2];
    const lenSq = nx * nx + ny * ny + nz * nz;
    if (lenSq > 1e-24) {
      const inv = 1 / Math.sqrt(lenSq);
      normals[o] = nx * inv;
      normals[o + 1] = ny * inv;
      normals[o + 2] = nz * inv;
    } else {
      normals[o] = 0;
      normals[o + 1] = 1;
      normals[o + 2] = 0;
    }
  }
  return normals;
}

function buildGridWireframeGeometry(
  positions: Float32Array,
  rows: number,
  cols: number,
  color: readonly [number, number, number, number]
): BufferGeometry {
  const horizCount = rows * (cols - 1);
  const vertCount = (rows - 1) * cols;
  const totalSegments = horizCount + vertCount;
  const linePos = new Float32Array(totalSegments * 6);
  const lineCol = new Float32Array(totalSegments * 8);
  let pOff = 0;
  let cOff = 0;

  const pushSeg = (a: number, b: number) => {
    const pa = a * 3;
    const pb = b * 3;
    linePos[pOff++] = positions[pa];
    linePos[pOff++] = positions[pa + 1];
    linePos[pOff++] = positions[pa + 2];
    linePos[pOff++] = positions[pb];
    linePos[pOff++] = positions[pb + 1];
    linePos[pOff++] = positions[pb + 2];
    for (let k = 0; k < 2; k++) {
      lineCol[cOff++] = color[0];
      lineCol[cOff++] = color[1];
      lineCol[cOff++] = color[2];
      lineCol[cOff++] = color[3];
    }
  };

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols - 1; c++) {
      pushSeg(r * cols + c, r * cols + c + 1);
    }
  }
  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < cols; c++) {
      pushSeg(r * cols + c, (r + 1) * cols + c);
    }
  }

  const { BufferGeometry } = fourGeometry();
  return new BufferGeometry({
    positions: linePos,
    colors: lineCol,
    mode: 'lines',
  });
}

function flattenPoints(points: readonly Vec3Tuple[] | Float64Array | Float32Array): Float32Array {
  if (points instanceof Float32Array) {
    if (points.length % 3 !== 0) {
      throw new RangeError('Flat point array length must be a multiple of 3.');
    }
    return points;
  }
  if (points instanceof Float64Array) {
    if (points.length % 3 !== 0) {
      throw new RangeError('Flat point array length must be a multiple of 3.');
    }
    return new Float32Array(points);
  }
  const out = new Float32Array(points.length * 3);
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    out[i * 3] = p[0];
    out[i * 3 + 1] = p[1];
    out[i * 3 + 2] = p[2];
  }
  return out;
}

function readGrid2D(
  data: readonly (readonly number[])[] | Float64Array | Float32Array,
  rows: number,
  cols: number,
  name: string
): Float64Array {
  const total = rows * cols;
  if (data instanceof Float64Array) {
    if (data.length < total) throw new RangeError(`${name} length ${data.length} < ${total}.`);
    return data;
  }
  if (data instanceof Float32Array) {
    if (data.length < total) throw new RangeError(`${name} length ${data.length} < ${total}.`);
    return new Float64Array(data);
  }
  if (data.length < rows) {
    throw new RangeError(`${name} row count ${data.length} < ${rows}.`);
  }
  const out = new Float64Array(total);
  for (let r = 0; r < rows; r++) {
    const row = data[r];
    if (row.length < cols) {
      throw new RangeError(`${name}[${r}] length ${row.length} < ${cols}.`);
    }
    const base = r * cols;
    for (let c = 0; c < cols; c++) {
      out[base + c] = row[c];
    }
  }
  return out;
}

function inferGridShape(
  data: readonly (readonly number[])[] | Float64Array | Float32Array,
  uSteps?: number,
  vSteps?: number
): [number, number] {
  if (Array.isArray(data)) {
    const rows = uSteps ?? data.length;
    const cols = vSteps ?? data[0]?.length ?? 0;
    return [rows, cols];
  }
  const len = data.length;
  if (uSteps && vSteps) return [uSteps, vSteps];
  if (uSteps) return [uSteps, Math.floor(len / uSteps)];
  if (vSteps) return [Math.floor(len / vSteps), vSteps];
  const side = Math.round(Math.sqrt(len));
  if (side * side !== len) {
    throw new RangeError('Flat parametric grid requires uSteps and vSteps (or square length).');
  }
  return [side, side];
}

// ---------------------------------------------------------------------------
// 1. Heightfield Surface Builder: z = f(x, y) (mapped to Y-up: X=x, Y=z, Z=y)
// ---------------------------------------------------------------------------

function buildSurfaceMeshes(spec: SurfaceSceneSpec): SceneMeshRecord[] {
  const nx = spec.x.length;
  const ny = spec.y.length;
  if (nx < 2 || ny < 2) {
    throw new RangeError('Surface spec requires at least 2 samples along x and y.');
  }
  const zFlat = readGrid2D(spec.z, ny, nx, 'surface.z');
  const vertexCount = nx * ny;
  const positions = new Float32Array(vertexCount * 3);
  const colors = new Float32Array(vertexCount * 4);
  const colormap = spec.colormap ?? 'viridis';

  let zMin = Infinity;
  let zMax = -Infinity;
  for (let i = 0; i < vertexCount; i++) {
    const zv = zFlat[i];
    if (Number.isFinite(zv)) {
      if (zv < zMin) zMin = zv;
      if (zv > zMax) zMax = zv;
    }
  }
  if (!Number.isFinite(zMin)) {
    zMin = 0;
    zMax = 1;
  }
  const zSpan = zMax - zMin > 1e-12 ? zMax - zMin : 1;

  const lut = getColormapLut(colormap);
  const invSpan = 1 / zSpan;
  for (let iy = 0; iy < ny; iy++) {
    const yVal = -spec.y[iy];
    const rowBase = iy * nx;
    for (let ix = 0; ix < nx; ix++) {
      const idx = rowBase + ix;
      const rawZ = zFlat[idx];
      const zv = Number.isFinite(rawZ) ? rawZ : zMin;
      const pOff = idx * 3;
      // Right-handed Y-up: X = x, Y = z (height), Z = -y
      positions[pOff] = spec.x[ix];
      positions[pOff + 1] = zv;
      positions[pOff + 2] = yVal;
      const t = (zv - zMin) * invSpan;
      const lutIdx = Math.round((t < 0 ? 0 : t > 1 ? 1 : t) * COLORMAP_LUT_STEPS) * 3;
      const cOff = idx * 4;
      colors[cOff] = lut[lutIdx];
      colors[cOff + 1] = lut[lutIdx + 1];
      colors[cOff + 2] = lut[lutIdx + 2];
      colors[cOff + 3] = 1;
    }
  }

  const quadCount = (nx - 1) * (ny - 1);
  const indices = makeIndexArray(quadCount * 6, vertexCount);
  let iOff = 0;
  for (let iy = 0; iy < ny - 1; iy++) {
    const row0 = iy * nx;
    const row1 = (iy + 1) * nx;
    for (let ix = 0; ix < nx - 1; ix++) {
      const a = row0 + ix;
      const b = row0 + ix + 1;
      const c = row1 + ix;
      const d = row1 + ix + 1;
      // CCW winding when viewed from +Y
      indices[iOff++] = a;
      indices[iOff++] = b;
      indices[iOff++] = d;
      indices[iOff++] = a;
      indices[iOff++] = d;
      indices[iOff++] = c;
    }
  }

  const { BufferGeometry } = fourGeometry();
  const { StandardMaterial, UnlitMaterial } = fourMaterials();
  const { Mesh, Renderable } = fourRender();
  const normals = computeUnitVertexNormals(positions, indices);
  const geometry = new BufferGeometry({
    positions,
    normals,
    colors,
    indices,
    mode: 'triangles',
  });
  const material = new StandardMaterial({
    baseColor: [1, 1, 1, 1],
    roughness: 0.55,
    metalness: 0.05,
    vertexColors: true,
    side: 'double',
  });
  const mesh = new Mesh<Material>(geometry, material);
  mesh.name = spec.title ? `${spec.title}_surface` : 'surface';

  const records: SceneMeshRecord[] = [
    { name: mesh.name, mesh, geometry, material, kind: 'surface' },
  ];

  if (spec.wireframe) {
    const wireGeo = buildGridWireframeGeometry(positions, ny, nx, [0.1, 0.14, 0.2, 0.7]);
    const wireMat = new UnlitMaterial({
      color: [1, 1, 1, 1],
      vertexColors: true,
      transparent: true,
      opacity: 0.65,
    });
    const wireNode = new Renderable<Material>(wireGeo, wireMat);
    wireNode.name = `${mesh.name}_wireframe`;
    records.push({
      name: wireNode.name,
      mesh: wireNode,
      geometry: wireGeo,
      material: wireMat,
      kind: 'wireframe',
    });
  }

  return records;
}

// ---------------------------------------------------------------------------
// 2. Parametric Surface Builder: (x(u,v), y(u,v), z(u,v))
// ---------------------------------------------------------------------------

function buildParametricMeshes(spec: ParametricSceneSpec): SceneMeshRecord[] {
  const [nu, nv] = inferGridShape(spec.x, spec.uSteps, spec.vSteps);
  if (nu < 2 || nv < 2) {
    throw new RangeError('Parametric spec requires at least 2x2 sampled grid.');
  }
  const xFlat = readGrid2D(spec.x, nu, nv, 'parametric.x');
  const yFlat = readGrid2D(spec.y, nu, nv, 'parametric.y');
  const zFlat = readGrid2D(spec.z, nu, nv, 'parametric.z');

  const vertexCount = nu * nv;
  const positions = new Float32Array(vertexCount * 3);
  const colors = new Float32Array(vertexCount * 4);
  const colormap = spec.colormap ?? 'plasma';

  let sMin = Infinity;
  let sMax = -Infinity;
  for (let i = 0; i < vertexCount; i++) {
    const x = Number.isFinite(xFlat[i]) ? xFlat[i] : 0;
    const y = Number.isFinite(yFlat[i]) ? yFlat[i] : 0;
    const z = Number.isFinite(zFlat[i]) ? zFlat[i] : 0;
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
    if (y < sMin) sMin = y;
    if (y > sMax) sMax = y;
  }
  const sSpan = sMax - sMin > 1e-12 ? sMax - sMin : 1;

  for (let i = 0; i < vertexCount; i++) {
    const t = (positions[i * 3 + 1] - sMin) / sSpan;
    writeColormapRgba(colormap, t, colors, i * 4, 1);
  }

  const quadCount = (nu - 1) * (nv - 1);
  const indices = makeIndexArray(quadCount * 6, vertexCount);
  let iOff = 0;
  for (let iu = 0; iu < nu - 1; iu++) {
    const r0 = iu * nv;
    const r1 = (iu + 1) * nv;
    for (let iv = 0; iv < nv - 1; iv++) {
      const a = r0 + iv;
      const b = r0 + iv + 1;
      const c = r1 + iv;
      const d = r1 + iv + 1;
      indices[iOff++] = a;
      indices[iOff++] = c;
      indices[iOff++] = b;
      indices[iOff++] = b;
      indices[iOff++] = c;
      indices[iOff++] = d;
    }
  }

  const { BufferGeometry } = fourGeometry();
  const { StandardMaterial, UnlitMaterial } = fourMaterials();
  const { Mesh, Renderable } = fourRender();
  const normals = computeUnitVertexNormals(positions, indices);
  const geometry = new BufferGeometry({
    positions,
    normals,
    colors,
    indices,
    mode: 'triangles',
  });
  const material = new StandardMaterial({
    baseColor: [1, 1, 1, 1],
    roughness: 0.45,
    metalness: 0.1,
    vertexColors: true,
    side: 'double',
  });
  const mesh = new Mesh<Material>(geometry, material);
  mesh.name = spec.title ? `${spec.title}_parametric` : 'parametric';

  const records: SceneMeshRecord[] = [
    { name: mesh.name, mesh, geometry, material, kind: 'surface' },
  ];

  if (spec.wireframe) {
    const wireGeo = buildGridWireframeGeometry(positions, nu, nv, [0.12, 0.16, 0.24, 0.7]);
    const wireMat = new UnlitMaterial({
      color: [1, 1, 1, 1],
      vertexColors: true,
      transparent: true,
      opacity: 0.65,
    });
    const wireNode = new Renderable<Material>(wireGeo, wireMat);
    wireNode.name = `${mesh.name}_wireframe`;
    records.push({
      name: wireNode.name,
      mesh: wireNode,
      geometry: wireGeo,
      material: wireMat,
      kind: 'wireframe',
    });
  }

  return records;
}

// ---------------------------------------------------------------------------
// 3. 3D Curve / Geodesic Builder (Tube mesh or Polyline)
// ---------------------------------------------------------------------------

function buildCurveGeometry(
  flat: Float32Array,
  options: {
    radius?: number;
    radialSegments?: number;
    color?: string | Vec3Tuple;
    colormap?: ScientificColormap;
    closed?: boolean;
    name: string;
  }
): SceneMeshRecord {
  const n = flat.length / 3;
  if (n < 2) {
    throw new RangeError('Curve3D requires at least 2 points.');
  }
  const fixedColor = options.color ? resolveColorRgba(options.color, [0.09, 0.31, 0.76, 1]) : null;
  const colormap = options.colormap ?? 'viridis';
  const radius = options.radius ?? 0;

  if (radius <= 0) {
    // Polyline as GL.LINES segments
    const segCount = options.closed ? n : n - 1;
    const positions = new Float32Array(segCount * 6);
    const colors = new Float32Array(segCount * 8);
    let pOff = 0;
    let cOff = 0;

    for (let s = 0; s < segCount; s++) {
      const i0 = s;
      const i1 = (s + 1) % n;
      positions[pOff++] = flat[i0 * 3];
      positions[pOff++] = flat[i0 * 3 + 1];
      positions[pOff++] = flat[i0 * 3 + 2];
      positions[pOff++] = flat[i1 * 3];
      positions[pOff++] = flat[i1 * 3 + 1];
      positions[pOff++] = flat[i1 * 3 + 2];

      if (fixedColor) {
        for (let k = 0; k < 2; k++) {
          colors[cOff++] = fixedColor[0];
          colors[cOff++] = fixedColor[1];
          colors[cOff++] = fixedColor[2];
          colors[cOff++] = fixedColor[3];
        }
      } else {
        writeColormapRgba(colormap, i0 / (n - 1), colors, cOff, 1);
        cOff += 4;
        writeColormapRgba(colormap, i1 / (n - 1), colors, cOff, 1);
        cOff += 4;
      }
    }

    const { BufferGeometry } = fourGeometry();
    const { UnlitMaterial } = fourMaterials();
    const { Renderable } = fourRender();
    const geometry = new BufferGeometry({ positions, colors, mode: 'lines' });
    const material = new UnlitMaterial({ color: [1, 1, 1, 1], vertexColors: true });
    const mesh = new Renderable<Material>(geometry, material);
    mesh.name = options.name;
    return { name: options.name, mesh, geometry, material, kind: 'curve' };
  }

  // Smooth parallel-transport tube mesh
  const segs = Math.max(4, Math.floor(options.radialSegments ?? 10));
  const ringCount = options.closed ? n + 1 : n;
  const vertexCount = ringCount * segs;
  const positions = new Float32Array(vertexCount * 3);
  const normals = new Float32Array(vertexCount * 3);
  const colors = new Float32Array(vertexCount * 4);

  // Initial tangent & perpendicular frame
  let tx = flat[3] - flat[0];
  let ty = flat[4] - flat[1];
  let tz = flat[5] - flat[2];
  let tLen = Math.hypot(tx, ty, tz);
  if (tLen < 1e-12) {
    tx = 1;
    ty = 0;
    tz = 0;
  } else {
    tx /= tLen;
    ty /= tLen;
    tz /= tLen;
  }

  // Pick initial reference vector not parallel to tangent
  let rx = Math.abs(ty) < 0.9 ? 0 : 1;
  let ry = Math.abs(ty) < 0.9 ? 1 : 0;
  let rz = 0;
  // Normal = normalize(cross(T, R))
  let nx = ty * rz - tz * ry;
  let ny = tz * rx - tx * rz;
  let nz = tx * ry - ty * rx;
  let nLen = Math.hypot(nx, ny, nz) || 1;
  nx /= nLen;
  ny /= nLen;
  nz /= nLen;

  const cosTable = new Float32Array(segs);
  const sinTable = new Float32Array(segs);
  for (let s = 0; s < segs; s++) {
    const a = (s / segs) * Math.PI * 2;
    cosTable[s] = Math.cos(a);
    sinTable[s] = Math.sin(a);
  }

  for (let i = 0; i < ringCount; i++) {
    const idx = i % n;
    const prev = idx > 0 ? idx - 1 : options.closed ? n - 1 : 0;
    const next = idx + 1 < n ? idx + 1 : options.closed ? 0 : n - 1;

    let ntx = flat[next * 3] - flat[prev * 3];
    let nty = flat[next * 3 + 1] - flat[prev * 3 + 1];
    let ntz = flat[next * 3 + 2] - flat[prev * 3 + 2];
    tLen = Math.hypot(ntx, nty, ntz);
    if (tLen > 1e-12) {
      ntx /= tLen;
      nty /= tLen;
      ntz /= tLen;
      // Parallel-transport previous normal to be orthogonal to new tangent
      const dot = nx * ntx + ny * nty + nz * ntz;
      nx -= dot * ntx;
      ny -= dot * nty;
      nz -= dot * ntz;
      nLen = Math.hypot(nx, ny, nz);
      if (nLen > 1e-8) {
        nx /= nLen;
        ny /= nLen;
        nz /= nLen;
      } else {
        rx = Math.abs(nty) < 0.9 ? 0 : 1;
        ry = Math.abs(nty) < 0.9 ? 1 : 0;
        rz = 0;
        nx = nty * rz - ntz * ry;
        ny = ntz * rx - ntx * rz;
        nz = ntx * ry - nty * rx;
        nLen = Math.hypot(nx, ny, nz) || 1;
        nx /= nLen;
        ny /= nLen;
        nz /= nLen;
      }
      tx = ntx;
      ty = nty;
      tz = ntz;
    }

    // Binormal B = cross(T, N)
    const bx = ty * nz - tz * ny;
    const by = tz * nx - tx * nz;
    const bz = tx * ny - ty * nx;

    const px = flat[idx * 3];
    const py = flat[idx * 3 + 1];
    const pz = flat[idx * 3 + 2];
    const tFrac = ringCount > 1 ? i / (ringCount - 1) : 0;

    for (let s = 0; s < segs; s++) {
      const c = cosTable[s];
      const sn = sinTable[s];
      const dnx = nx * c + bx * sn;
      const dny = ny * c + by * sn;
      const dnz = nz * c + bz * sn;
      const dLen = Math.hypot(dnx, dny, dnz) || 1;
      const ux = dnx / dLen;
      const uy = dny / dLen;
      const uz = dnz / dLen;

      const vIdx = i * segs + s;
      const pOff = vIdx * 3;
      positions[pOff] = px + ux * radius;
      positions[pOff + 1] = py + uy * radius;
      positions[pOff + 2] = pz + uz * radius;

      normals[pOff] = ux;
      normals[pOff + 1] = uy;
      normals[pOff + 2] = uz;

      const cOff = vIdx * 4;
      if (fixedColor) {
        colors[cOff] = fixedColor[0];
        colors[cOff + 1] = fixedColor[1];
        colors[cOff + 2] = fixedColor[2];
        colors[cOff + 3] = fixedColor[3];
      } else {
        writeColormapRgba(colormap, tFrac, colors, cOff, 1);
      }
    }
  }

  const quadCount = (ringCount - 1) * segs;
  const indices = makeIndexArray(quadCount * 6, vertexCount);
  let iOff = 0;
  for (let i = 0; i < ringCount - 1; i++) {
    const r0 = i * segs;
    const r1 = (i + 1) * segs;
    for (let s = 0; s < segs; s++) {
      const sNext = (s + 1) % segs;
      const a = r0 + s;
      const b = r0 + sNext;
      const c = r1 + s;
      const d = r1 + sNext;
      indices[iOff++] = a;
      indices[iOff++] = c;
      indices[iOff++] = b;
      indices[iOff++] = b;
      indices[iOff++] = c;
      indices[iOff++] = d;
    }
  }

  const { BufferGeometry } = fourGeometry();
  const { StandardMaterial } = fourMaterials();
  const { Mesh } = fourRender();
  const geometry = new BufferGeometry({
    positions,
    normals,
    colors,
    indices,
    mode: 'triangles',
  });
  const material = new StandardMaterial({
    baseColor: [1, 1, 1, 1],
    roughness: 0.4,
    metalness: 0.15,
    vertexColors: true,
    side: 'double',
  });
  const mesh = new Mesh<Material>(geometry, material);
  mesh.name = options.name;
  return { name: options.name, mesh, geometry, material, kind: 'curve' };
}

function buildCurve3DMeshes(spec: Curve3DSceneSpec): SceneMeshRecord[] {
  const flat = flattenPoints(spec.points);
  return [
    buildCurveGeometry(flat, {
      radius: spec.radius,
      radialSegments: spec.radialSegments,
      color: spec.color,
      colormap: spec.colormap,
      closed: spec.closed,
      name: spec.title ? `${spec.title}_curve` : 'curve3d',
    }),
  ];
}

// ---------------------------------------------------------------------------
// 4. 3D Vector Field Builder (Single merged arrow mesh)
// ---------------------------------------------------------------------------

function buildVectorFieldMeshes(spec: VectorFieldSceneSpec): SceneMeshRecord[] {
  const orig = flattenPoints(spec.origins);
  const dirs = flattenPoints(spec.directions);
  const count = Math.min(orig.length / 3, dirs.length / 3);
  if (count < 1) {
    throw new RangeError('VectorField requires at least 1 origin/direction pair.');
  }

  const scale = spec.scale ?? 1;
  const headRatio = Math.min(0.6, Math.max(0.15, spec.headLengthRatio ?? 0.28));
  const colormap = spec.colormap ?? 'viridis';
  const colorByMag = spec.colorByMagnitude ?? true;
  const segs = 6; // Hexagonal prism + cone per arrow: fast & crisp

  // Pre-scan magnitudes
  const mags = new Float64Array(count);
  let minMag = Infinity;
  let maxMag = 0;
  let activeCount = 0;
  for (let i = 0; i < count; i++) {
    const m = Math.hypot(dirs[i * 3], dirs[i * 3 + 1], dirs[i * 3 + 2]);
    mags[i] = m;
    if (m > 1e-12) {
      activeCount++;
      if (m < minMag) minMag = m;
      if (m > maxMag) maxMag = m;
    }
  }
  if (activeCount === 0) {
    throw new RangeError('VectorField contains no non-zero vectors.');
  }
  const magSpan = maxMag - minMag > 1e-12 ? maxMag - minMag : 1;

  // Per arrow: shaft ring0 (segs), shaft ring1 (segs), cone base ring (segs), cone tip (1)
  const vertsPerArrow = segs * 3 + 1;
  // Triangles per arrow: shaft sides (segs * 2) + cone sides (segs)
  const trisPerArrow = segs * 3;
  const totalVerts = activeCount * vertsPerArrow;
  const positions = new Float32Array(totalVerts * 3);
  const colors = new Float32Array(totalVerts * 4);
  const indices = makeIndexArray(activeCount * trisPerArrow * 3, totalVerts);

  const cosT = new Float32Array(segs);
  const sinT = new Float32Array(segs);
  for (let s = 0; s < segs; s++) {
    const a = (s / segs) * Math.PI * 2;
    cosT[s] = Math.cos(a);
    sinT[s] = Math.sin(a);
  }

  const lut = getColormapLut(colormap);
  const invMagSpan = 1 / magSpan;
  let vCursor = 0;
  let iCursor = 0;

  for (let i = 0; i < count; i++) {
    const mag = mags[i];
    if (mag <= 1e-12) continue;

    const totalLen = mag * scale;
    const shaftLen = totalLen * (1 - headRatio);
    const sRad = spec.shaftRadius ?? Math.max(totalLen * 0.035, 0.01);
    const hRad = spec.headRadius ?? Math.max(totalLen * 0.095, 0.025);

    const i3 = i * 3;
    const ox = orig[i3];
    const oy = orig[i3 + 1];
    const oz = orig[i3 + 2];

    const invMag = 1 / mag;
    const dx = dirs[i3] * invMag;
    const dy = dirs[i3 + 1] * invMag;
    const dz = dirs[i3 + 2] * invMag;

    // Orthonormal basis (U, V, D)
    let ux: number;
    let uy: number;
    let uz: number;
    if (Math.abs(dy) < 0.9) {
      ux = -dz;
      uy = 0;
      uz = dx;
    } else {
      ux = 0;
      uy = dz;
      uz = -dy;
    }
    const uInv = 1 / (Math.sqrt(ux * ux + uy * uy + uz * uz) || 1);
    ux *= uInv;
    uy *= uInv;
    uz *= uInv;
    const vx = dy * uz - dz * uy;
    const vy = dz * ux - dx * uz;
    const vz = dx * uy - dy * ux;

    const tColor = colorByMag ? (mag - minMag) * invMagSpan : 0.65;
    const lutIdx = Math.round((tColor < 0 ? 0 : tColor > 1 ? 1 : tColor) * COLORMAP_LUT_STEPS) * 3;
    const cr = lut[lutIdx];
    const cg = lut[lutIdx + 1];
    const cb = lut[lutIdx + 2];

    const ring0 = vCursor;
    // Ring 0 (base of shaft at along = 0, radius = sRad)
    for (let s = 0; s < segs; s++) {
      const c = cosT[s] * sRad;
      const sn = sinT[s] * sRad;
      const pOff = vCursor * 3;
      positions[pOff] = ox + ux * c + vx * sn;
      positions[pOff + 1] = oy + uy * c + vy * sn;
      positions[pOff + 2] = oz + uz * c + vz * sn;
      const cOff = vCursor * 4;
      colors[cOff] = cr;
      colors[cOff + 1] = cg;
      colors[cOff + 2] = cb;
      colors[cOff + 3] = 1;
      vCursor++;
    }

    const sx = ox + dx * shaftLen;
    const sy = oy + dy * shaftLen;
    const sz = oz + dz * shaftLen;

    const ring1 = vCursor;
    // Ring 1 (top of shaft at along = shaftLen, radius = sRad)
    for (let s = 0; s < segs; s++) {
      const c = cosT[s] * sRad;
      const sn = sinT[s] * sRad;
      const pOff = vCursor * 3;
      positions[pOff] = sx + ux * c + vx * sn;
      positions[pOff + 1] = sy + uy * c + vy * sn;
      positions[pOff + 2] = sz + uz * c + vz * sn;
      const cOff = vCursor * 4;
      colors[cOff] = cr;
      colors[cOff + 1] = cg;
      colors[cOff + 2] = cb;
      colors[cOff + 3] = 1;
      vCursor++;
    }

    const coneRing = vCursor;
    // Cone base ring (at along = shaftLen, radius = hRad)
    for (let s = 0; s < segs; s++) {
      const c = cosT[s] * hRad;
      const sn = sinT[s] * hRad;
      const pOff = vCursor * 3;
      positions[pOff] = sx + ux * c + vx * sn;
      positions[pOff + 1] = sy + uy * c + vy * sn;
      positions[pOff + 2] = sz + uz * c + vz * sn;
      const cOff = vCursor * 4;
      colors[cOff] = cr;
      colors[cOff + 1] = cg;
      colors[cOff + 2] = cb;
      colors[cOff + 3] = 1;
      vCursor++;
    }

    const tipVertex = vCursor;
    const tipOff = tipVertex * 3;
    positions[tipOff] = ox + dx * totalLen;
    positions[tipOff + 1] = oy + dy * totalLen;
    positions[tipOff + 2] = oz + dz * totalLen;
    const tipCOff = tipVertex * 4;
    colors[tipCOff] = cr;
    colors[tipCOff + 1] = cg;
    colors[tipCOff + 2] = cb;
    colors[tipCOff + 3] = 1;
    vCursor++;

    for (let s = 0; s < segs; s++) {
      const sNext = s + 1 < segs ? s + 1 : 0;
      // Shaft quad
      indices[iCursor++] = ring0 + s;
      indices[iCursor++] = ring1 + s;
      indices[iCursor++] = ring0 + sNext;
      indices[iCursor++] = ring0 + sNext;
      indices[iCursor++] = ring1 + s;
      indices[iCursor++] = ring1 + sNext;
      // Cone face
      indices[iCursor++] = coneRing + s;
      indices[iCursor++] = tipVertex;
      indices[iCursor++] = coneRing + sNext;
    }
  }

  const { BufferGeometry } = fourGeometry();
  const { StandardMaterial } = fourMaterials();
  const { Mesh } = fourRender();
  const normals = computeUnitVertexNormals(positions, indices);
  const geometry = new BufferGeometry({
    positions,
    normals,
    colors,
    indices,
    mode: 'triangles',
  });
  const material = new StandardMaterial({
    baseColor: [1, 1, 1, 1],
    roughness: 0.45,
    metalness: 0.1,
    vertexColors: true,
    side: 'double',
  });
  const mesh = new Mesh<Material>(geometry, material);
  mesh.name = spec.title ? `${spec.title}_vectorField` : 'vectorField';
  return [{ name: mesh.name, mesh, geometry, material, kind: 'vectors' }];
}

// ---------------------------------------------------------------------------
// 5. Tensor Glyph Builder (3x3 Symmetric Jacobi Eigendecomposition -> Ellipsoids)
// ---------------------------------------------------------------------------

interface Eigen3x3 {
  /** Eigenvalues [l0, l1, l2]. */
  readonly values: [number, number, number];
  /** Columns are unit eigenvectors (3x3 column-major: v0=0..2, v1=3..5, v2=6..8). */
  readonly vectors: Float64Array;
}

/** Exact Jacobi eigendecomposition for a 3x3 symmetric matrix. */
function eigenSymmetric3x3(tensor: readonly number[]): Eigen3x3 {
  let a00: number, a11: number, a22: number, a01: number, a02: number, a12: number;
  if (tensor.length === 9) {
    a00 = tensor[0];
    a01 = 0.5 * (tensor[1] + tensor[3]);
    a02 = 0.5 * (tensor[2] + tensor[6]);
    a11 = tensor[4];
    a12 = 0.5 * (tensor[5] + tensor[7]);
    a22 = tensor[8];
  } else if (tensor.length === 6) {
    [a00, a11, a22, a01, a02, a12] = tensor;
  } else {
    throw new RangeError('Each tensor must have 9 (3x3) or 6 (symmetric Voigt) numbers.');
  }

  // Matrix A stored as 3x3 row-major
  const A = new Float64Array([a00, a01, a02, a01, a11, a12, a02, a12, a22]);
  // V starts as identity (column-major: col j = V[j*3 .. j*3+2])
  const V = new Float64Array([1, 0, 0, 0, 1, 0, 0, 0, 1]);

  const pairs: readonly [number, number][] = [
    [0, 1],
    [0, 2],
    [1, 2],
  ];

  for (let sweep = 0; sweep < 12; sweep++) {
    let maxOff = 0;
    for (const [p, q] of pairs) {
      const apq = A[p * 3 + q];
      const absApq = Math.abs(apq);
      if (absApq > maxOff) maxOff = absApq;
      if (absApq < 1e-13) continue;

      const app = A[p * 3 + p];
      const aqq = A[q * 3 + q];
      const tau = (aqq - app) / (2 * apq);
      const t =
        tau >= 0 ? 1 / (tau + Math.sqrt(1 + tau * tau)) : -1 / (-tau + Math.sqrt(1 + tau * tau));
      const c = 1 / Math.sqrt(1 + t * t);
      const s = t * c;

      A[p * 3 + p] = app - t * apq;
      A[q * 3 + q] = aqq + t * apq;
      A[p * 3 + q] = 0;
      A[q * 3 + p] = 0;

      const r = 3 - p - q;
      const apr = A[p * 3 + r];
      const aqr = A[q * 3 + r];
      const newApr = c * apr - s * aqr;
      const newAqr = s * apr + c * aqr;
      A[p * 3 + r] = newApr;
      A[r * 3 + p] = newApr;
      A[q * 3 + r] = newAqr;
      A[r * 3 + q] = newAqr;

      for (let k = 0; k < 3; k++) {
        const vp = V[p * 3 + k];
        const vq = V[q * 3 + k];
        V[p * 3 + k] = c * vp - s * vq;
        V[q * 3 + k] = s * vp + c * vq;
      }
    }
    if (maxOff < 1e-13) break;
  }

  return {
    values: [A[0], A[4], A[8]],
    vectors: V,
  };
}

function buildTensorGlyphMeshes(spec: TensorGlyphSceneSpec): SceneMeshRecord[] {
  const centers = flattenPoints(spec.centers);
  const count = Math.min(centers.length / 3, spec.tensors.length);
  if (count < 1) {
    throw new RangeError('TensorGlyph requires at least 1 center and 1 tensor.');
  }

  const scale = spec.scale ?? 1;
  const latSegs = Math.max(6, Math.floor(spec.segments ?? 12));
  const lonSegs = Math.max(8, latSegs * 2);
  const colormap = spec.colormap ?? 'coolwarm';

  // Precompute unit sphere vertices & indices
  const sphereVerts = (latSegs + 1) * (lonSegs + 1);
  const unitSphere = new Float32Array(sphereVerts * 3);
  let uOff = 0;
  for (let lat = 0; lat <= latSegs; lat++) {
    const theta = (lat / latSegs) * Math.PI;
    const sinT = Math.sin(theta);
    const cosT = Math.cos(theta);
    for (let lon = 0; lon <= lonSegs; lon++) {
      const phi = (lon / lonSegs) * Math.PI * 2;
      unitSphere[uOff++] = sinT * Math.cos(phi);
      unitSphere[uOff++] = cosT;
      unitSphere[uOff++] = sinT * Math.sin(phi);
    }
  }

  const trisPerGlyph = latSegs * lonSegs * 2;
  const totalVerts = count * sphereVerts;
  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const colors = new Float32Array(totalVerts * 4);
  const indices = makeIndexArray(count * trisPerGlyph * 3, totalVerts);

  const eigens: Eigen3x3[] = [];
  let minAniso = Infinity;
  let maxAniso = -Infinity;
  const scores = new Float64Array(count);

  for (let g = 0; g < count; g++) {
    const eig = eigenSymmetric3x3(spec.tensors[g]);
    eigens.push(eig);
    const [l0, l1, l2] = eig.values;
    const mean = (Math.abs(l0) + Math.abs(l1) + Math.abs(l2)) / 3;
    scores[g] = mean;
    if (mean < minAniso) minAniso = mean;
    if (mean > maxAniso) maxAniso = mean;
  }
  const scoreSpan = maxAniso - minAniso > 1e-12 ? maxAniso - minAniso : 1;

  const axisLinePos = spec.showPrincipalAxes ? new Float32Array(count * 3 * 6) : null;
  const axisLineCol = spec.showPrincipalAxes ? new Float32Array(count * 3 * 8) : null;
  let aPosOff = 0;
  let aColOff = 0;

  let iCursor = 0;
  for (let g = 0; g < count; g++) {
    const cx = centers[g * 3];
    const cy = centers[g * 3 + 1];
    const cz = centers[g * 3 + 2];
    const { values, vectors } = eigens[g];
    const r0 = Math.max(Math.abs(values[0]) * scale, 1e-3);
    const r1 = Math.max(Math.abs(values[1]) * scale, 1e-3);
    const r2 = Math.max(Math.abs(values[2]) * scale, 1e-3);
    const inv0 = 1 / r0;
    const inv1 = 1 / r1;
    const inv2 = 1 / r2;

    const v0x = vectors[0],
      v0y = vectors[1],
      v0z = vectors[2];
    const v1x = vectors[3],
      v1y = vectors[4],
      v1z = vectors[5];
    const v2x = vectors[6],
      v2y = vectors[7],
      v2z = vectors[8];

    const tScore = count === 1 ? 0.65 : (scores[g] - minAniso) / scoreSpan;
    const baseVertex = g * sphereVerts;

    const lut = getColormapLut(colormap);
    const baseT = 0.2 + 0.6 * tScore;
    for (let v = 0; v < sphereVerts; v++) {
      const v3 = v * 3;
      const sx = unitSphere[v3];
      const sy = unitSphere[v3 + 1];
      const sz = unitSphere[v3 + 2];

      const p0 = sx * r0;
      const p1 = sy * r1;
      const p2 = sz * r2;

      const outV = baseVertex + v;
      const pOff = outV * 3;
      positions[pOff] = cx + v0x * p0 + v1x * p1 + v2x * p2;
      positions[pOff + 1] = cy + v0y * p0 + v1y * p1 + v2y * p2;
      positions[pOff + 2] = cz + v0z * p0 + v1z * p1 + v2z * p2;

      // Normal transformed by inverse transpose = V * diag(1/r) * s
      const q0 = sx * inv0;
      const q1 = sy * inv1;
      const q2 = sz * inv2;
      const nx = v0x * q0 + v1x * q1 + v2x * q2;
      const ny = v0y * q0 + v1y * q1 + v2y * q2;
      const nz = v0z * q0 + v1z * q1 + v2z * q2;
      const nLenSq = nx * nx + ny * ny + nz * nz;
      if (nLenSq > 1e-24) {
        const invLen = 1 / Math.sqrt(nLenSq);
        normals[pOff] = nx * invLen;
        normals[pOff + 1] = ny * invLen;
        normals[pOff + 2] = nz * invLen;
      } else {
        normals[pOff] = 0;
        normals[pOff + 1] = 1;
        normals[pOff + 2] = 0;
      }

      // Blend glyph score with directional eigenvalue sign tint
      const localT = baseT + 0.2 * (0.5 + 0.5 * sy);
      const clampedT = localT < 0 ? 0 : localT > 1 ? 1 : localT;
      const lutIdx = Math.round(clampedT * COLORMAP_LUT_STEPS) * 3;
      const cOff = outV * 4;
      colors[cOff] = lut[lutIdx];
      colors[cOff + 1] = lut[lutIdx + 1];
      colors[cOff + 2] = lut[lutIdx + 2];
      colors[cOff + 3] = 1;
    }

    for (let lat = 0; lat < latSegs; lat++) {
      const row0 = baseVertex + lat * (lonSegs + 1);
      const row1 = baseVertex + (lat + 1) * (lonSegs + 1);
      for (let lon = 0; lon < lonSegs; lon++) {
        const a = row0 + lon;
        const b = row0 + lon + 1;
        const c = row1 + lon;
        const d = row1 + lon + 1;
        indices[iCursor++] = a;
        indices[iCursor++] = c;
        indices[iCursor++] = b;
        indices[iCursor++] = b;
        indices[iCursor++] = c;
        indices[iCursor++] = d;
      }
    }

    if (axisLinePos && axisLineCol) {
      const axesInfo: readonly [
        number,
        number,
        number,
        number,
        readonly [number, number, number],
      ][] = [
        [v0x, v0y, v0z, r0 * 1.25, [0.85, 0.15, 0.2]],
        [v1x, v1y, v1z, r1 * 1.25, [0.1, 0.72, 0.3]],
        [v2x, v2y, v2z, r2 * 1.25, [0.15, 0.35, 0.9]],
      ];
      for (const [ax, ay, az, len, col] of axesInfo) {
        axisLinePos[aPosOff++] = cx - ax * len;
        axisLinePos[aPosOff++] = cy - ay * len;
        axisLinePos[aPosOff++] = cz - az * len;
        axisLinePos[aPosOff++] = cx + ax * len;
        axisLinePos[aPosOff++] = cy + ay * len;
        axisLinePos[aPosOff++] = cz + az * len;
        for (let k = 0; k < 2; k++) {
          axisLineCol[aColOff++] = col[0];
          axisLineCol[aColOff++] = col[1];
          axisLineCol[aColOff++] = col[2];
          axisLineCol[aColOff++] = 1;
        }
      }
    }
  }

  const { BufferGeometry } = fourGeometry();
  const { StandardMaterial, UnlitMaterial } = fourMaterials();
  const { Mesh, Renderable } = fourRender();
  const geometry = new BufferGeometry({
    positions,
    normals,
    colors,
    indices,
    mode: 'triangles',
  });
  const material = new StandardMaterial({
    baseColor: [1, 1, 1, 1],
    roughness: 0.35,
    metalness: 0.15,
    vertexColors: true,
    side: 'double',
  });
  const mesh = new Mesh<Material>(geometry, material);
  mesh.name = spec.title ? `${spec.title}_tensorGlyph` : 'tensorGlyph';

  const records: SceneMeshRecord[] = [{ name: mesh.name, mesh, geometry, material, kind: 'glyph' }];

  if (axisLinePos && axisLineCol) {
    const axisGeo = new BufferGeometry({
      positions: axisLinePos,
      colors: axisLineCol,
      mode: 'lines',
    });
    const axisMat = new UnlitMaterial({ color: [1, 1, 1, 1], vertexColors: true });
    const axisNode = new Renderable<Material>(axisGeo, axisMat);
    axisNode.name = `${mesh.name}_principalAxes`;
    records.push({
      name: axisNode.name,
      mesh: axisNode,
      geometry: axisGeo,
      material: axisMat,
      kind: 'axes',
    });
  }

  return records;
}

// ---------------------------------------------------------------------------
// 6. Minkowski / Spacetime Diagram Builder
// ---------------------------------------------------------------------------

function buildSpacetimeMeshes(spec: SpacetimeSceneSpec): SceneMeshRecord[] {
  const tMin = spec.tMin ?? -2;
  const tMax = spec.tMax ?? 2;
  if (!(tMax > tMin)) {
    throw new RangeError('Spacetime requires tMax > tMin.');
  }
  const c = spec.c ?? 1;
  const segs = Math.max(12, Math.floor(spec.radialSegments ?? 32));
  const records: SceneMeshRecord[] = [];

  if (spec.showLightCone !== false) {
    // Build future (t > 0) and past (t < 0) light cones as a unified double-cone mesh
    const rings = 16;
    const parts: (readonly [number, number])[] = [];
    if (tMax > 0) parts.push([0, tMax]);
    if (tMin < 0) parts.push([tMin, 0]);
    const vertsPerCone = (rings + 1) * (segs + 1);
    const totalVerts = parts.length * vertsPerCone;
    const positions = new Float32Array(totalVerts * 3);
    const colors = new Float32Array(totalVerts * 4);
    const indices = makeIndexArray(parts.length * rings * segs * 6, totalVerts);

    let iCursor = 0;
    const invSqrt2 = Math.SQRT1_2;
    const normals = new Float32Array(totalVerts * 3);

    parts.forEach(([tStart, tEnd], partIdx) => {
      const baseVertex = partIdx * vertsPerCone;
      const isFuture = tEnd > 0 && tStart >= 0;

      for (let r = 0; r <= rings; r++) {
        const frac = r / rings;
        const t = tStart + (tEnd - tStart) * frac;
        const radius = Math.abs(t) * c;
        for (let s = 0; s <= segs; s++) {
          const phi = (s / segs) * Math.PI * 2;
          const cosP = Math.cos(phi);
          const sinP = Math.sin(phi);
          const vIdx = baseVertex + r * (segs + 1) + s;
          const pOff = vIdx * 3;
          positions[pOff] = radius * cosP;
          positions[pOff + 1] = t;
          positions[pOff + 2] = radius * sinP;

          // Cone outward unit normal
          normals[pOff] = cosP * invSqrt2;
          normals[pOff + 1] = (isFuture ? -1 : 1) * invSqrt2;
          normals[pOff + 2] = sinP * invSqrt2;

          const cOff = vIdx * 4;
          if (isFuture) {
            // Warm golden-amber future light cone
            colors[cOff] = 0.92;
            colors[cOff + 1] = 0.62;
            colors[cOff + 2] = 0.12;
            colors[cOff + 3] = 0.45;
          } else {
            // Cool cyan-blue past light cone
            colors[cOff] = 0.14;
            colors[cOff + 1] = 0.46;
            colors[cOff + 2] = 0.88;
            colors[cOff + 3] = 0.45;
          }
        }
      }

      for (let r = 0; r < rings; r++) {
        const row0 = baseVertex + r * (segs + 1);
        const row1 = baseVertex + (r + 1) * (segs + 1);
        for (let s = 0; s < segs; s++) {
          const a = row0 + s;
          const b = row0 + s + 1;
          const cIdx = row1 + s;
          const d = row1 + s + 1;
          indices[iCursor++] = a;
          indices[iCursor++] = cIdx;
          indices[iCursor++] = b;
          indices[iCursor++] = b;
          indices[iCursor++] = cIdx;
          indices[iCursor++] = d;
        }
      }
    });

    const { BufferGeometry } = fourGeometry();
    const { StandardMaterial } = fourMaterials();
    const { Mesh } = fourRender();
    const geometry = new BufferGeometry({
      positions,
      normals,
      colors,
      indices,
      mode: 'triangles',
    });
    const material = new StandardMaterial({
      baseColor: [1, 1, 1, 1],
      roughness: 0.4,
      metalness: 0.05,
      vertexColors: true,
      transparent: true,
      opacity: 0.45,
      side: 'double',
    });
    const mesh = new Mesh<Material>(geometry, material);
    mesh.name = 'light_cone';
    records.push({ name: mesh.name, mesh, geometry, material, kind: 'spacetime' });
  }

  // Worldlines
  const worldlines = spec.worldlines ?? [
    {
      name: 'stationary_observer',
      points: [
        [0, tMin, 0],
        [0, tMax, 0],
      ] as const,
      color: '#174fc2',
      radius: 0.035,
    },
  ];
  for (let i = 0; i < worldlines.length; i++) {
    const wl = worldlines[i];
    const flat = flattenPoints(wl.points);
    if (flat.length < 6) continue;
    records.push(
      buildCurveGeometry(flat, {
        radius: wl.radius ?? 0.035,
        radialSegments: 8,
        color: wl.color ?? '#006f5d',
        colormap: spec.colormap ?? 'viridis',
        name: wl.name ?? `worldline_${i}`,
      })
    );
  }

  return records;
}

// ---------------------------------------------------------------------------
// Scene Bounds, Framing & Main Entry Point: buildScientificScene
// ---------------------------------------------------------------------------

function computeSceneBounds(meshes: readonly SceneMeshRecord[]): SceneBounds {
  let minX = Infinity,
    minY = Infinity,
    minZ = Infinity;
  let maxX = -Infinity,
    maxY = -Infinity,
    maxZ = -Infinity;

  for (const record of meshes) {
    if (record.kind === 'axes' || record.kind === 'grid') continue;
    const b = record.geometry.computeBounds();
    if (!Number.isFinite(b.min.x)) continue;
    if (b.min.x < minX) minX = b.min.x;
    if (b.min.y < minY) minY = b.min.y;
    if (b.min.z < minZ) minZ = b.min.z;
    if (b.max.x > maxX) maxX = b.max.x;
    if (b.max.y > maxY) maxY = b.max.y;
    if (b.max.z > maxZ) maxZ = b.max.z;
  }

  if (!Number.isFinite(minX)) {
    minX = minY = minZ = -1;
    maxX = maxY = maxZ = 1;
  }

  const cx = 0.5 * (minX + maxX);
  const cy = 0.5 * (minY + maxY);
  const cz = 0.5 * (minZ + maxZ);
  const radius = Math.max(0.5 * Math.hypot(maxX - minX, maxY - minY, maxZ - minZ), 0.25);

  return {
    min: [minX, minY, minZ],
    max: [maxX, maxY, maxZ],
    center: [cx, cy, cz],
    radius,
  };
}

/**
 * Build a complete FourJS Scene from a structured declarative Scene3DSpec.
 * Never evaluates arbitrary JavaScript code.
 */
export function buildScientificScene(spec: Scene3DSpec): BuiltScientificScene {
  const t0 = performance.now();
  const { axesGeometry, gridGeometry } = fourGeometry();
  const { UnlitMaterial } = fourMaterials();
  const { Vector3 } = fourMath();
  const { Renderable } = fourRender();
  const { DirectionalLight, HemisphereLight, PerspectiveCamera, Scene, resolveWorldTransforms } =
    fourScene();
  const scene = new Scene();
  scene.name = spec.title ?? `mathts_${spec.kind}`;
  scene.ambientLight[0] = 0.3;
  scene.ambientLight[1] = 0.32;
  scene.ambientLight[2] = 0.36;

  // Build primary scientific meshes
  let meshes: SceneMeshRecord[];
  switch (spec.kind) {
    case 'surface':
      meshes = buildSurfaceMeshes(spec);
      break;
    case 'parametric':
      meshes = buildParametricMeshes(spec);
      break;
    case 'curve3d':
      meshes = buildCurve3DMeshes(spec);
      break;
    case 'vectorField':
      meshes = buildVectorFieldMeshes(spec);
      break;
    case 'tensorGlyph':
      meshes = buildTensorGlyphMeshes(spec);
      break;
    case 'spacetime':
      meshes = buildSpacetimeMeshes(spec);
      break;
  }

  const bounds = computeSceneBounds(meshes);
  const guideExtent = Math.max(bounds.radius * 1.4, 1);

  if (spec.grid) {
    const gridGeo = gridGeometry({
      size: guideExtent * 2,
      divisions: 10,
      color: [0.76, 0.8, 0.85],
      centerColor: [0.45, 0.52, 0.62],
    });
    // SVG uses the material color for lines even with per-vertex colors enabled.
    const gridMat = new UnlitMaterial({ color: [0.76, 0.8, 0.85, 1], vertexColors: true });
    const gridNode = new Renderable<Material>(gridGeo, gridMat);
    gridNode.name = 'reference_grid';
    gridNode.position.set(bounds.center[0], bounds.min[1], bounds.center[2]);
    meshes.push({
      name: gridNode.name,
      mesh: gridNode,
      geometry: gridGeo,
      material: gridMat,
      kind: 'grid',
    });
  }

  if (spec.axes) {
    const axesGeo = axesGeometry(guideExtent);
    const axesMat = new UnlitMaterial({ color: [0.35, 0.42, 0.52, 1], vertexColors: true });
    const axesNode = new Renderable<Material>(axesGeo, axesMat);
    axesNode.name = 'coordinate_axes';
    meshes.push({
      name: axesNode.name,
      mesh: axesNode,
      geometry: axesGeo,
      material: axesMat,
      kind: 'axes',
    });
  }

  for (const record of meshes) {
    scene.add(record.mesh);
  }

  // Lighting
  const hemi = new HemisphereLight({
    color: [0.85, 0.9, 1.0],
    groundColor: [0.22, 0.24, 0.28],
    intensity: 0.6,
  });
  hemi.name = 'hemisphere_light';

  const keyLight = new DirectionalLight({
    color: [1.0, 0.98, 0.94],
    intensity: 1.8,
  });
  keyLight.name = 'key_light';
  keyLight.position.set(
    bounds.center[0] + bounds.radius * 2,
    bounds.center[1] + bounds.radius * 3,
    bounds.center[2] + bounds.radius * 2
  );
  keyLight.lookAt(new Vector3(bounds.center[0], bounds.center[1], bounds.center[2]));

  const fillLight = new DirectionalLight({
    color: [0.7, 0.82, 1.0],
    intensity: 0.7,
  });
  fillLight.name = 'fill_light';
  fillLight.position.set(
    bounds.center[0] - bounds.radius * 2,
    bounds.center[1] + bounds.radius,
    bounds.center[2] - bounds.radius * 2
  );
  fillLight.lookAt(new Vector3(bounds.center[0], bounds.center[1], bounds.center[2]));

  scene.add(hemi, keyLight, fillLight);

  // Camera framing
  const fovDeg = spec.camera?.fov ?? 45;
  const fovRad = (fovDeg * Math.PI) / 180;
  const target: [number, number, number] = spec.camera?.target
    ? [spec.camera.target[0], spec.camera.target[1], spec.camera.target[2]]
    : [bounds.center[0], bounds.center[1], bounds.center[2]];

  const defaultDist = (bounds.radius / Math.sin(fovRad / 2)) * 1.15;
  const camPos: Vec3Tuple = spec.camera?.position ?? [
    target[0] + defaultDist * 0.62,
    target[1] + defaultDist * 0.52,
    target[2] + defaultDist * 0.72,
  ];

  const camera = new PerspectiveCamera({
    fieldOfView: fovRad,
    aspect: 4 / 3,
    near: Math.max(bounds.radius * 0.005, 0.01),
    far: Math.max(bounds.radius * 50, 500),
  });
  camera.name = 'main_camera';
  camera.position.set(camPos[0], camPos[1], camPos[2]);
  camera.lookAt(new Vector3(target[0], target[1], target[2]));
  camera.updateProjectionMatrix();
  camera.updateViewMatrix();
  scene.add(camera);

  resolveWorldTransforms(scene);

  // Gather stats
  let vertices = 0;
  let triangles = 0;
  let lines = 0;
  for (const record of meshes) {
    vertices += record.geometry.vertexCount;
    if (record.geometry.mode === 'triangles') {
      triangles += Math.floor(record.geometry.drawCount / 3);
    } else if (record.geometry.mode === 'lines') {
      lines += Math.floor(record.geometry.drawCount / 2);
    }
  }

  const background = resolveColorRgba(spec.background, [0.975, 0.982, 0.992, 1]);
  const buildMs = performance.now() - t0;

  return {
    spec,
    scene,
    camera,
    target,
    meshes,
    stats: { vertices, triangles, lines, buildMs },
    bounds,
    background,
    dispose() {
      for (const record of meshes) {
        record.geometry.dispose();
        record.material.dispose();
      }
    },
  };
}

// ---------------------------------------------------------------------------
// Headless SVG Vector Renderer (using FourJS projectScene)
// ---------------------------------------------------------------------------

function escapeXml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

const LINEAR_TO_HEX_STEPS = 4095;
let linearToHexLut: readonly string[] | undefined;

function getLinearToHexLut(): readonly string[] {
  if (linearToHexLut) return linearToHexLut;
  const { linearToSrgb } = fourMath();
  const table = new Array<string>(LINEAR_TO_HEX_STEPS + 1);
  for (let i = 0; i <= LINEAR_TO_HEX_STEPS; i++) {
    const s = Math.round(clamp01(linearToSrgb(i / LINEAR_TO_HEX_STEPS)) * 255);
    table[i] = s < 16 ? '0' + s.toString(16) : s.toString(16);
  }
  linearToHexLut = table;
  return table;
}

function linearRgbToCssHex(r: number, g: number, b: number): string {
  const lut = getLinearToHexLut();
  const ri =
    r <= 0 || !Number.isFinite(r)
      ? 0
      : r >= 1
        ? LINEAR_TO_HEX_STEPS
        : (r * LINEAR_TO_HEX_STEPS + 0.5) | 0;
  const gi =
    g <= 0 || !Number.isFinite(g)
      ? 0
      : g >= 1
        ? LINEAR_TO_HEX_STEPS
        : (g * LINEAR_TO_HEX_STEPS + 0.5) | 0;
  const bi =
    b <= 0 || !Number.isFinite(b)
      ? 0
      : b >= 1
        ? LINEAR_TO_HEX_STEPS
        : (b * LINEAR_TO_HEX_STEPS + 0.5) | 0;
  return '#' + lut[ri] + lut[gi] + lut[bi];
}

export function isBuiltScientificScene(
  input: Scene3DSpec | BuiltScientificScene
): input is BuiltScientificScene {
  return 'scene' in input && 'meshes' in input && 'camera' in input;
}

/**
 * Project a FourJS scientific 3D scene to standalone SVG using @danielsimonjr/fourjs-render-svg.
 * Works identically in Node (headless) and browsers without requiring a GPU.
 */
export function renderSceneToSvg(
  specOrBuilt: Scene3DSpec | BuiltScientificScene,
  options: RenderSvgOptions = {}
): string {
  const owned = !isBuiltScientificScene(specOrBuilt);
  const built = owned ? buildScientificScene(specOrBuilt) : specOrBuilt;
  const width = Math.max(64, Math.round(options.width ?? 640));
  const height = Math.max(64, Math.round(options.height ?? 480));

  try {
    const { createFullscreenViewport, resolveWorldTransforms } = fourScene();
    const { SVG_NAMESPACE, projectScene } = fourRenderSvg();
    built.camera.aspect = width / height;
    built.camera.updateProjectionMatrix();
    built.camera.updateViewMatrix();
    resolveWorldTransforms(built.scene);

    const view = {
      ...createFullscreenViewport(built.camera, 'svg-export'),
      x: 0,
      y: 0,
      width,
      height,
      normalized: false,
      clearColor: built.background,
    };

    const projection = projectScene(built.scene, view, {
      viewportPixels: { width, height },
      sortObjects: true,
      sortElements: true,
    });

    const bgHex = linearRgbToCssHex(built.background[0], built.background[1], built.background[2]);
    const title = built.spec.title ?? `MathTS 3D ${built.spec.kind}`;

    // Key light direction for flat Lambertian shading in SVG
    const lx = 0.45;
    const ly = 0.75;
    const lz = 0.48;

    const elements = projection.elements;
    const parts = new Array<string>(elements.length + 5);
    let outIdx = 0;
    parts[outIdx++] =
      `<svg xmlns="${SVG_NAMESPACE}" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${escapeXml(title)}">`;
    parts[outIdx++] = `<title>${escapeXml(title)}</title>`;
    parts[outIdx++] = `<rect width="${width}" height="${height}" fill="${bgHex}"/>`;
    parts[outIdx++] = '<g stroke-linecap="round" stroke-linejoin="round">';

    const hexLut = getLinearToHexLut();
    const halfW = 0.5 * width;
    const halfH = 0.5 * height;
    const toPx = (ndcX: number) => ((ndcX + 1) * halfW).toFixed(2);
    const toPy = (ndcY: number) => ((1 - ndcY) * halfH).toFixed(2);

    for (let eIdx = 0; eIdx < elements.length; eIdx++) {
      const prim = elements[eIdx];
      // Average vertex linear color or fall back to material color
      let r = 0.25,
        g = 0.5,
        b = 0.8,
        a = 1;
      const pColors = prim.colors;
      if (pColors && pColors.length > 0) {
        const cLen = pColors.length;
        r = 0;
        g = 0;
        b = 0;
        a = 0;
        for (let ci = 0; ci < cLen; ci++) {
          const c = pColors[ci];
          r += c.x;
          g += c.y;
          b += c.z;
          a += c.w;
        }
        const inv = 1 / cLen;
        r *= inv;
        g *= inv;
        b *= inv;
        a *= inv;
      } else {
        const item = prim.item;
        if (item.kind === 'standard') {
          r = item.material.baseColor[0];
          g = item.material.baseColor[1];
          b = item.material.baseColor[2];
          a = item.material.baseColor[3] * item.material.opacity;
        } else if (item.kind === 'unlit' || item.kind === 'lit') {
          r = item.material.color[0];
          g = item.material.color[1];
          b = item.material.color[2];
          a = item.material.color[3] * item.material.opacity;
        }
      }

      const verts = prim.vertices;
      if (prim.mode === 'triangles' && verts.length >= 3) {
        // Apply subtle Lambert shading for depth cues
        let shade = 0.85;
        const pNormals = prim.normals;
        if (pNormals && pNormals.length > 0) {
          let nx = 0,
            ny = 0,
            nz = 0;
          for (let ni = 0; ni < pNormals.length; ni++) {
            const n = pNormals[ni];
            nx += n.x;
            ny += n.y;
            nz += n.z;
          }
          const nLen = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
          const ndotl = Math.abs((nx * lx + ny * ly + nz * lz) / nLen);
          shade = 0.35 + 0.65 * ndotl;
        }
        const sr = r * shade;
        const sg = g * shade;
        const sb = b * shade;
        const ri =
          sr <= 0 ? 0 : sr >= 1 ? LINEAR_TO_HEX_STEPS : (sr * LINEAR_TO_HEX_STEPS + 0.5) | 0;
        const gi =
          sg <= 0 ? 0 : sg >= 1 ? LINEAR_TO_HEX_STEPS : (sg * LINEAR_TO_HEX_STEPS + 0.5) | 0;
        const bi =
          sb <= 0 ? 0 : sb >= 1 ? LINEAR_TO_HEX_STEPS : (sb * LINEAR_TO_HEX_STEPS + 0.5) | 0;
        const fill = '#' + hexLut[ri] + hexLut[gi] + hexLut[bi];
        let pts: string;
        if (verts.length === 3) {
          const v0 = verts[0];
          const v1 = verts[1];
          const v2 = verts[2];
          pts = `${toPx(v0.x)},${toPy(v0.y)} ${toPx(v1.x)},${toPy(v1.y)} ${toPx(v2.x)},${toPy(v2.y)}`;
        } else {
          pts = verts.map((v) => `${toPx(v.x)},${toPy(v.y)}`).join(' ');
        }
        if (a < 0.99) {
          parts[outIdx++] =
            `<polygon points="${pts}" fill="${fill}" fill-opacity="${clamp01(a).toFixed(2)}" stroke="${fill}" stroke-width="0.35"/>`;
        } else {
          parts[outIdx++] =
            `<polygon points="${pts}" fill="${fill}" stroke="${fill}" stroke-width="0.35"/>`;
        }
      } else if (prim.mode === 'lines' && verts.length >= 2) {
        const stroke = linearRgbToCssHex(r, g, b);
        const opacityAttr = a < 0.99 ? ` stroke-opacity="${clamp01(a).toFixed(2)}"` : '';
        parts[outIdx++] =
          `<line x1="${toPx(verts[0].x)}" y1="${toPy(verts[0].y)}" x2="${toPx(verts[1].x)}" y2="${toPy(verts[1].y)}" stroke="${stroke}" stroke-width="1.2"${opacityAttr}/>`;
      } else if (prim.mode === 'points' && verts.length >= 1) {
        const fill = linearRgbToCssHex(r, g, b);
        parts[outIdx++] =
          `<circle cx="${toPx(verts[0].x)}" cy="${toPy(verts[0].y)}" r="2" fill="${fill}"/>`;
      }
    }

    parts[outIdx++] = '</g></svg>';
    parts.length = outIdx;
    return parts.join('\n');
  } finally {
    if (owned) built.dispose();
  }
}

// ---------------------------------------------------------------------------
// Interactive Browser Viewport Controller (Orbit / Pan / Zoom + Backend Badge)
// ---------------------------------------------------------------------------

const BACKEND_BADGE_LABELS: Record<RenderBackend, string> = {
  webgpu: 'WebGPU',
  webgl: 'WebGL',
  canvas: 'Canvas2D',
  svg: 'SVG',
};

/**
 * Mount an interactive FourJS 3D viewport into a browser container element.
 * Supports pointer orbit (drag), pan (shift-drag / right-drag), zoom (wheel),
 * double-click view reset, and automatic backend negotiation & fallback.
 */
export async function mountSceneViewport(
  container: HTMLElement,
  spec: Scene3DSpec,
  options: MountViewportOptions = {}
): Promise<SceneViewportHandle> {
  const doc = container.ownerDocument;
  let built = buildScientificScene(spec);
  let width = Math.max(120, Math.round(options.width ?? (container.clientWidth || 640)));
  let height = Math.max(120, Math.round(options.height ?? (container.clientHeight || 420)));

  const wrapper = doc.createElement('div');
  wrapper.className = 'fourjs-viewport';
  wrapper.style.position = 'relative';
  wrapper.style.width = '100%';
  wrapper.style.height = '100%';
  wrapper.style.overflow = 'hidden';
  wrapper.style.touchAction = 'none';
  wrapper.style.userSelect = 'none';

  // Negotiate and initialize the best renderer with safe fallback down the ladder
  const negotiated = await negotiateBackend(options.preferred);
  const startIndex = BACKEND_PRIORITY.indexOf(negotiated.backend);
  const candidates = BACKEND_PRIORITY.slice(Math.max(0, startIndex));

  let activeBackend: RenderBackend = 'svg';
  let renderer: Renderer | null = null;
  let surfaceEl: HTMLCanvasElement | SVGSVGElement | null = null;

  for (const candidate of candidates) {
    // FourJS Canvas2D only applies a flat material to triangles. Let SVG
    // draw vertex color maps and line guides when no GPU is available.
    if (
      candidate === 'canvas' &&
      options.preferred !== 'canvas' &&
      built.meshes.some(({ geometry }) => geometry.colors || geometry.mode !== 'triangles')
    )
      continue;
    if (candidate === 'svg') {
      const { SVG_NAMESPACE, SvgRenderer, isSvgSurface } = await fourRenderSvgAsync();
      const svgEl = doc.createElementNS(SVG_NAMESPACE, 'svg');
      svgEl.setAttribute('width', String(width));
      svgEl.setAttribute('height', String(height));
      svgEl.style.display = 'block';
      svgEl.style.width = '100%';
      svgEl.style.height = '100%';
      if (!isSvgSurface(svgEl)) {
        throw new Error('SVG surface is unavailable in this environment.');
      }
      const svgRenderer = new SvgRenderer(svgEl);
      await svgRenderer.initialize({ canvas: svgEl });
      svgRenderer.resize(width, height, 1);
      renderer = svgRenderer;
      surfaceEl = svgEl;
      activeBackend = 'svg';
      break;
    }

    const canvas = doc.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';

    try {
      let instance: Renderer;
      if (candidate === 'webgpu') {
        const { WebgpuRenderer } = await fourRenderWebgpuAsync();
        instance = new WebgpuRenderer();
      } else if (candidate === 'webgl') {
        const { WebglRenderer } = await fourRenderWebglAsync();
        instance = new WebglRenderer();
      } else {
        const { Canvas2dRenderer } = await fourRenderCanvasAsync();
        instance = new Canvas2dRenderer({ canvas });
      }
      await instance.initialize({ canvas, antialias: true });
      const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
      instance.resize(width, height, dpr);
      renderer = instance;
      surfaceEl = canvas;
      activeBackend = candidate;
      break;
    } catch {
      // Fall through to next backend in the ladder
    }
  }

  if (surfaceEl) wrapper.appendChild(surfaceEl);

  // Backend status badge
  let badge: HTMLSpanElement | null = null;
  if (options.showBadge !== false) {
    badge = doc.createElement('span');
    badge.className = 'fourjs-backend-badge';
    badge.setAttribute('data-backend', activeBackend);
    badge.setAttribute('role', 'status');
    badge.textContent = BACKEND_BADGE_LABELS[activeBackend];
    badge.style.position = 'absolute';
    badge.style.top = '8px';
    badge.style.right = '8px';
    badge.style.pointerEvents = 'none';
    wrapper.appendChild(badge);
  }

  container.replaceChildren(wrapper);

  // Spherical orbit camera state
  const { Vector3 } = fourMath();
  const { createFullscreenViewport, resolveWorldTransforms } = fourScene();
  const targetVec = new Vector3(built.target[0], built.target[1], built.target[2]);
  const initialTarget = targetVec.clone();
  const initialOffset = built.camera.position.clone().sub(targetVec);
  let radius = Math.max(initialOffset.length(), 0.25);
  let theta = Math.atan2(initialOffset.x, initialOffset.z);
  let phi = Math.acos(Math.max(-0.999, Math.min(0.999, initialOffset.y / radius)));
  const initialRadius = radius;
  const initialTheta = theta;
  const initialPhi = phi;

  function applyOrbitToCamera() {
    const sinPhi = Math.sin(phi);
    const x = targetVec.x + radius * sinPhi * Math.sin(theta);
    const y = targetVec.y + radius * Math.cos(phi);
    const z = targetVec.z + radius * sinPhi * Math.cos(theta);
    built.camera.position.set(x, y, z);
    built.camera.aspect = width / Math.max(height, 1);
    built.camera.lookAt(targetVec);
    built.camera.updateProjectionMatrix();
    built.camera.updateViewMatrix();
  }

  function renderFrame() {
    if (!renderer) return;
    applyOrbitToCamera();
    resolveWorldTransforms(built.scene);
    const view = {
      ...createFullscreenViewport(built.camera, 'viewport'),
      clearColor: built.background,
    };
    renderer.render(built.scene, [view]);
  }

  function resetCamera() {
    targetVec.copy(initialTarget);
    radius = initialRadius;
    theta = initialTheta;
    phi = initialPhi;
    renderFrame();
  }

  // Pointer orbit / pan / wheel zoom / double-click reset
  const ac = new AbortController();
  const { signal } = ac;
  let dragging = false;
  let mode: 'orbit' | 'pan' = 'orbit';
  let lastX = 0;
  let lastY = 0;

  wrapper.addEventListener(
    'contextmenu',
    (e) => {
      e.preventDefault();
    },
    { signal }
  );

  wrapper.addEventListener(
    'pointerdown',
    (e) => {
      dragging = true;
      mode = e.button === 2 || e.shiftKey ? 'pan' : 'orbit';
      lastX = e.clientX;
      lastY = e.clientY;
      wrapper.setPointerCapture?.(e.pointerId);
    },
    { signal }
  );

  wrapper.addEventListener(
    'pointermove',
    (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;

      if (mode === 'orbit') {
        theta -= dx * 0.008;
        phi = Math.max(0.05, Math.min(Math.PI - 0.05, phi - dy * 0.008));
      } else {
        // Pan in camera right / up plane
        const panScale = radius * 0.002;
        const rightX = Math.cos(theta);
        const rightZ = -Math.sin(theta);
        targetVec.x -= rightX * dx * panScale;
        targetVec.z -= rightZ * dx * panScale;
        targetVec.y += dy * panScale;
      }
      renderFrame();
    },
    { signal }
  );

  const endDrag = () => {
    dragging = false;
  };
  wrapper.addEventListener('pointerup', endDrag, { signal });
  wrapper.addEventListener('pointercancel', endDrag, { signal });

  wrapper.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const factor = Math.exp(e.deltaY * 0.0012);
      radius = Math.max(
        built.bounds.radius * 0.2,
        Math.min(built.bounds.radius * 25, radius * factor)
      );
      renderFrame();
    },
    { signal, passive: false }
  );

  wrapper.addEventListener('dblclick', resetCamera, { signal });

  renderFrame();

  return {
    get backend() {
      return activeBackend;
    },
    get built() {
      return built;
    },
    renderFrame,
    updateSpec(nextSpec: Scene3DSpec) {
      built.dispose();
      built = buildScientificScene(nextSpec);
      targetVec.set(built.target[0], built.target[1], built.target[2]);
      const off = built.camera.position.clone().sub(targetVec);
      radius = Math.max(off.length(), 0.25);
      theta = Math.atan2(off.x, off.z);
      phi = Math.acos(Math.max(-0.999, Math.min(0.999, off.y / radius)));
      renderFrame();
    },
    getCameraState(): CameraState {
      return {
        position: [built.camera.position.x, built.camera.position.y, built.camera.position.z],
        target: [targetVec.x, targetVec.y, targetVec.z],
        fov: (built.camera.fieldOfView * 180) / Math.PI,
      };
    },
    resetCamera,
    resize(nextWidth: number, nextHeight: number) {
      width = Math.max(64, Math.round(nextWidth));
      height = Math.max(64, Math.round(nextHeight));
      const dpr =
        activeBackend === 'svg'
          ? 1
          : typeof window !== 'undefined'
            ? window.devicePixelRatio || 1
            : 1;
      renderer?.resize(width, height, dpr);
      renderFrame();
    },
    dispose() {
      ac.abort();
      renderer?.dispose();
      renderer = null;
      built.dispose();
      wrapper.remove();
    },
  };
}
