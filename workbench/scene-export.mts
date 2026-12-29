/**
 * Canonical 3D & Vector Scene Export Formats (§14 of MathTS Workbench Specification).
 *
 * Dependency-free exporters built on FourJS BufferGeometry & exportMeshHierarchyGlb:
 * - glTF 2.0 JSON (.gltf, model/gltf+json) with embedded base64 data URI buffer
 * - Binary glTF 2.0 (.glb, model/gltf-binary) with 4-byte aligned JSON + BIN chunks
 * - OpenUSD ASCII (.usda, application/vnd.usd) with #usda 1.0, upAxis = "Y", Mesh & BasisCurves
 * - Standalone Vector SVG (.svg, image/svg+xml) via FourJS CPU scene projection
 * - Canonical format decision tree (§14)
 */
import type { GlbCamera, GlbMeshNode, GlbSurface } from '@danielsimonjr/fourjs-geometry';
import type { Material } from '@danielsimonjr/fourjs-materials';
import { fourGeometry, fourMaterials } from './fourjs-loader.mjs';
import {
  buildScientificScene,
  isBuiltScientificScene,
  renderSceneToSvg,
  type BuiltScientificScene,
  type RenderSvgOptions,
  type Scene3DSpec,
  type SceneMeshRecord,
} from './scene3d.mjs';

export type SceneExportInput = Scene3DSpec | BuiltScientificScene;

export const GLTF_GENERATOR = 'MathTS Workbench (FourJS)';
const GLB_MAGIC = 0x46546c67; // 'glTF'
const GLB_VERSION = 2;
const GLB_CHUNK_JSON = 0x4e4f534a; // 'JSON'
const GLB_CHUNK_BIN = 0x004e4942; // 'BIN\0'
const utf8Decoder = new TextDecoder();
const utf8Encoder = new TextEncoder();

// ---------------------------------------------------------------------------
// Base64 & GLB Chunk Utilities (Zero-dependency, Node + Browser compatible)
// ---------------------------------------------------------------------------

function encodeBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString('base64');
  }
  const chunks: string[] = [];
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    chunks.push(String.fromCharCode(...bytes.subarray(i, i + chunkSize)));
  }
  return btoa(chunks.join(''));
}

interface UnpackedGlb {
  readonly document: Record<string, unknown>;
  readonly bin: Uint8Array;
}

function unpackGlbBuffer(buffer: ArrayBuffer): UnpackedGlb {
  const view = new DataView(buffer);
  const magic = view.getUint32(0, true);
  const version = view.getUint32(4, true);
  if (magic !== GLB_MAGIC || version !== GLB_VERSION) {
    throw new RangeError('Invalid GLB container emitted by FourJS geometry exporter.');
  }

  const jsonLen = view.getUint32(12, true);
  const jsonType = view.getUint32(16, true);
  if (jsonType !== GLB_CHUNK_JSON) {
    throw new RangeError('Expected JSON chunk as first GLB chunk.');
  }
  const jsonBytes = new Uint8Array(buffer, 20, jsonLen);
  const jsonText = utf8Decoder.decode(jsonBytes).trimEnd();
  const document = JSON.parse(jsonText) as Record<string, unknown>;

  const binOffset = 20 + jsonLen;
  let bin: Uint8Array = new Uint8Array(0);
  if (binOffset + 8 <= buffer.byteLength) {
    const binLen = view.getUint32(binOffset, true);
    const binType = view.getUint32(binOffset + 4, true);
    if (binType === GLB_CHUNK_BIN) {
      bin = new Uint8Array(buffer, binOffset + 8, binLen);
    }
  }

  return { document, bin };
}

function packGlbBuffer(document: Record<string, unknown>, bin: Uint8Array): Uint8Array {
  const jsonRaw = utf8Encoder.encode(JSON.stringify(document));
  const jsonPaddedLen = Math.ceil(jsonRaw.length / 4) * 4;
  const hasBin = bin.byteLength > 0;
  const binPaddedLen = hasBin ? Math.ceil(bin.byteLength / 4) * 4 : 0;

  const totalLen = 12 + 8 + jsonPaddedLen + (hasBin ? 8 + binPaddedLen : 0);
  const out = new Uint8Array(totalLen);
  const view = new DataView(out.buffer);

  // 12-byte GLB header
  view.setUint32(0, GLB_MAGIC, true);
  view.setUint32(4, GLB_VERSION, true);
  view.setUint32(8, totalLen, true);

  // JSON chunk (0x20 space padding per glTF 2.0 spec §4.4.2)
  view.setUint32(12, jsonPaddedLen, true);
  view.setUint32(16, GLB_CHUNK_JSON, true);
  out.set(jsonRaw, 20);
  out.fill(0x20, 20 + jsonRaw.length, 20 + jsonPaddedLen);

  // BIN chunk (0x00 zero padding per glTF 2.0 spec §4.4.2)
  if (hasBin) {
    const binChunkStart = 20 + jsonPaddedLen;
    view.setUint32(binChunkStart, binPaddedLen, true);
    view.setUint32(binChunkStart + 4, GLB_CHUNK_BIN, true);
    out.set(bin, binChunkStart + 8);
  }

  return out;
}

// ---------------------------------------------------------------------------
// FourJS Scene -> GlbMeshNode Hierarchy Conversion
// ---------------------------------------------------------------------------

function clamp01(v: number): number {
  if (!Number.isFinite(v) || v < 0) return 0;
  return v > 1 ? 1 : v;
}

function materialToGlbSurface(material: Material): GlbSurface {
  const { StandardMaterial, UnlitMaterial } = fourMaterials();
  if (material instanceof StandardMaterial) {
    return {
      color: [
        clamp01(material.baseColor[0]),
        clamp01(material.baseColor[1]),
        clamp01(material.baseColor[2]),
        clamp01(material.baseColor[3] * material.opacity),
      ],
      metalness: clamp01(material.metalness),
      roughness: clamp01(material.roughness),
      emissive: [
        clamp01(material.emissive[0]),
        clamp01(material.emissive[1]),
        clamp01(material.emissive[2]),
      ],
      ior: material.ior,
      transparent: material.transparent,
      doubleSided: material.side === 'double',
      vertexColors: material.vertexColors,
      unlit: material.unlit,
    };
  }
  if (material instanceof UnlitMaterial) {
    return {
      color: [
        clamp01(material.color[0]),
        clamp01(material.color[1]),
        clamp01(material.color[2]),
        clamp01(material.color[3] * material.opacity),
      ],
      metalness: 0,
      roughness: 1,
      emissive: [0, 0, 0],
      ior: 1.5,
      transparent: material.transparent,
      doubleSided: material.side === 'double',
      vertexColors: material.vertexColors,
      unlit: true,
    };
  }
  return {
    color: [1, 1, 1, clamp01(material.opacity)],
    metalness: 0,
    roughness: 0.7,
    emissive: [0, 0, 0],
    ior: 1.5,
    transparent: material.transparent,
    doubleSided: material.side === 'double',
    vertexColors: true,
  };
}

function buildGlbHierarchy(built: BuiltScientificScene): UnpackedGlb {
  const nodes: GlbMeshNode[] = [];
  const rootIndices: number[] = [];

  for (const record of built.meshes) {
    const pos = record.mesh.position;
    const rot = record.mesh.rotation;
    const scl = record.mesh.scale;
    const hasTransform =
      pos.x !== 0 ||
      pos.y !== 0 ||
      pos.z !== 0 ||
      rot.x !== 0 ||
      rot.y !== 0 ||
      rot.z !== 0 ||
      rot.w !== 1 ||
      scl.x !== 1 ||
      scl.y !== 1 ||
      scl.z !== 1;

    const index = nodes.length;
    nodes.push({
      name: record.name,
      geometry: record.geometry,
      surface: materialToGlbSurface(record.material),
      ...(hasTransform
        ? {
            trs: {
              translation: [pos.x, pos.y, pos.z],
              rotation: [rot.x, rot.y, rot.z, rot.w],
              scale: [scl.x, scl.y, scl.z],
            },
          }
        : {}),
    });
    rootIndices.push(index);
  }

  // Export camera node with exact glTF perspective lens
  const cam = built.camera;
  const glbCamera: GlbCamera = {
    type: 'perspective',
    perspective: {
      yfov: cam.fieldOfView,
      aspectRatio: cam.aspect,
      znear: cam.near,
      zfar: Number.isFinite(cam.far) ? cam.far : undefined,
    },
  };
  const camIndex = nodes.length;
  nodes.push({
    name: cam.name || 'main_camera',
    camera: glbCamera,
    trs: {
      translation: [cam.position.x, cam.position.y, cam.position.z],
      rotation: [cam.rotation.x, cam.rotation.y, cam.rotation.z, cam.rotation.w],
      scale: [1, 1, 1],
    },
  });
  rootIndices.push(camIndex);

  const { exportMeshHierarchyGlb } = fourGeometry();
  const rawGlb = exportMeshHierarchyGlb(
    nodes,
    [{ name: built.spec.title ?? `mathts_${built.spec.kind}`, nodes: rootIndices }],
    [],
    undefined,
    0
  );

  const unpacked = unpackGlbBuffer(rawGlb);
  const asset = (unpacked.document.asset ?? {}) as Record<string, unknown>;
  unpacked.document.asset = {
    ...asset,
    version: '2.0',
    generator: GLTF_GENERATOR,
  };
  return unpacked;
}

function withBuiltScene<T>(input: SceneExportInput, fn: (built: BuiltScientificScene) => T): T {
  if (isBuiltScientificScene(input)) return fn(input);
  const built = buildScientificScene(input);
  try {
    return fn(built);
  } finally {
    built.dispose();
  }
}

// ---------------------------------------------------------------------------
// Public Exporters: glTF 2.0 (.gltf), GLB (.glb), OpenUSD (.usda), SVG (.svg)
// ---------------------------------------------------------------------------

/**
 * Export a scientific 3D scene as human-readable, Git-diffable glTF 2.0 JSON (.gltf)
 * with an embedded base64 data URI buffer.
 */
export function exportSceneGltf(specOrBuilt: SceneExportInput): string {
  return withBuiltScene(specOrBuilt, (built) => {
    const { document, bin } = buildGlbHierarchy(built);
    const buffers = Array.isArray(document.buffers)
      ? (document.buffers as Record<string, unknown>[])
      : [];
    if (bin.byteLength > 0 && buffers.length > 0) {
      buffers[0] = {
        ...buffers[0],
        byteLength: bin.byteLength,
        uri: `data:application/octet-stream;base64,${encodeBase64(bin)}`,
      };
      document.buffers = buffers;
    }
    return JSON.stringify(document, null, 2);
  });
}

/**
 * Export a scientific 3D scene as compact Binary glTF 2.0 (.glb).
 * Guarantees a valid 12-byte GLB header and 4-byte aligned JSON + BIN chunks.
 */
export function exportSceneGlb(specOrBuilt: SceneExportInput): Uint8Array {
  return withBuiltScene(specOrBuilt, (built) => {
    const { document, bin } = buildGlbHierarchy(built);
    return packGlbBuffer(document, bin);
  });
}

// ---------------------------------------------------------------------------
// OpenUSD ASCII Exporter (.usda)
// ---------------------------------------------------------------------------

function sanitizeUsdIdentifier(raw: string, fallback: string, used: Set<string>): string {
  let clean = raw.replace(/[^A-Za-z0-9_]/g, '_');
  if (!clean || !/^[A-Za-z_]/.test(clean)) clean = `${fallback}_${clean}`;
  let candidate = clean;
  let counter = 1;
  while (used.has(candidate)) {
    candidate = `${clean}_${counter++}`;
  }
  used.add(candidate);
  return candidate;
}

function fmtFloat(value: number): string {
  if (!Number.isFinite(value)) return '0';
  const abs = value < 0 ? -value : value;
  if (abs < 1e-7) return '0';
  if (abs >= 0.01 && abs < 1e5) {
    const rounded = Math.round(value * 1e5) / 1e5;
    return String(rounded);
  }
  return String(Number(value.toPrecision(6)));
}

function formatVec3Array(data: Float32Array, offsetX = 0, offsetY = 0, offsetZ = 0): string {
  const count = data.length / 3;
  if (count === 0) return '[]';
  const items = new Array<string>(count);
  for (let i = 0; i < count; i++) {
    const o = i * 3;
    items[i] =
      '(' +
      fmtFloat(data[o] + offsetX) +
      ', ' +
      fmtFloat(data[o + 1] + offsetY) +
      ', ' +
      fmtFloat(data[o + 2] + offsetZ) +
      ')';
  }
  return '[' + items.join(', ') + ']';
}

function formatColor3Array(rgba: Float32Array): string {
  const count = rgba.length / 4;
  if (count === 0) return '[]';
  const items = new Array<string>(count);
  for (let i = 0; i < count; i++) {
    const o = i * 4;
    const r = rgba[o];
    const g = rgba[o + 1];
    const b = rgba[o + 2];
    items[i] =
      '(' +
      fmtFloat(r <= 0 || !Number.isFinite(r) ? 0 : r >= 1 ? 1 : r) +
      ', ' +
      fmtFloat(g <= 0 || !Number.isFinite(g) ? 0 : g >= 1 ? 1 : g) +
      ', ' +
      fmtFloat(b <= 0 || !Number.isFinite(b) ? 0 : b >= 1 ? 1 : b) +
      ')';
  }
  return '[' + items.join(', ') + ']';
}

function formatSequentialIndices(count: number): string {
  if (count <= 0) return '';
  const items = new Array<number>(count);
  for (let i = 0; i < count; i++) items[i] = i;
  return items.join(', ');
}

function emitUsdMeshPrim(record: SceneMeshRecord, primName: string): string {
  const geo = record.geometry;
  const pos = geo.positions;
  const ox = record.mesh.position.x;
  const oy = record.mesh.position.y;
  const oz = record.mesh.position.z;
  const b = geo.computeBounds();
  const minStr = `(${fmtFloat(b.min.x + ox)}, ${fmtFloat(b.min.y + oy)}, ${fmtFloat(b.min.z + oz)})`;
  const maxStr = `(${fmtFloat(b.max.x + ox)}, ${fmtFloat(b.max.y + oy)}, ${fmtFloat(b.max.z + oz)})`;

  if (geo.mode === 'lines') {
    const segCount = Math.floor(geo.drawCount / 2);
    const counts = segCount > 0 ? '2, '.repeat(segCount - 1) + '2' : '';
    let pointData = pos;
    let colorData = geo.colors;
    if (geo.indices) {
      const idx = geo.indices;
      pointData = new Float32Array(idx.length * 3);
      if (geo.colors) colorData = new Float32Array(idx.length * 4);
      for (let i = 0; i < idx.length; i++) {
        const vi = idx[i];
        pointData[i * 3] = pos[vi * 3];
        pointData[i * 3 + 1] = pos[vi * 3 + 1];
        pointData[i * 3 + 2] = pos[vi * 3 + 2];
        if (colorData && geo.colors) {
          colorData[i * 4] = geo.colors[vi * 4];
          colorData[i * 4 + 1] = geo.colors[vi * 4 + 1];
          colorData[i * 4 + 2] = geo.colors[vi * 4 + 2];
          colorData[i * 4 + 3] = geo.colors[vi * 4 + 3];
        }
      }
    }
    const lines = [
      `    def BasisCurves "${primName}"`,
      '    {',
      `        float3[] extent = [${minStr}, ${maxStr}]`,
      '        uniform token type = "linear"',
      `        int[] curveVertexCounts = [${counts}]`,
      `        point3f[] points = ${formatVec3Array(pointData, ox, oy, oz)}`,
    ];
    if (colorData) {
      lines.push(
        `        color3f[] primvars:displayColor = ${formatColor3Array(colorData)} (`,
        '            interpolation = "vertex"',
        '        )'
      );
    }
    lines.push('    }');
    return lines.join('\n');
  }

  // Triangle mesh prim
  const triCount = Math.floor(geo.drawCount / 3);
  const faceVertexCounts = triCount > 0 ? '3, '.repeat(triCount - 1) + '3' : '';
  const faceVertexIndices = geo.indices
    ? geo.indices.join(', ')
    : formatSequentialIndices(triCount * 3);

  const lines = [
    `    def Mesh "${primName}"`,
    '    {',
    `        float3[] extent = [${minStr}, ${maxStr}]`,
    `        int[] faceVertexCounts = [${faceVertexCounts}]`,
    `        int[] faceVertexIndices = [${faceVertexIndices}]`,
    `        point3f[] points = ${formatVec3Array(pos, ox, oy, oz)}`,
  ];

  if (geo.normals) {
    lines.push(
      `        normal3f[] normals = ${formatVec3Array(geo.normals)} (`,
      '            interpolation = "vertex"',
      '        )'
    );
  }

  if (geo.colors) {
    lines.push(
      `        color3f[] primvars:displayColor = ${formatColor3Array(geo.colors)} (`,
      '            interpolation = "vertex"',
      '        )'
    );
  }

  lines.push('        uniform token subdivisionScheme = "none"', '    }');
  return lines.join('\n');
}

/**
 * Export a scientific 3D scene as valid OpenUSD ASCII (.usda).
 */
export function exportSceneUsda(specOrBuilt: SceneExportInput): string {
  return withBuiltScene(specOrBuilt, (built) => {
    const title = (built.spec.title ?? `MathTS ${built.spec.kind}`).replace(/"/g, '\\"');
    const usedNames = new Set<string>(['World']);
    const primBlocks: string[] = [];

    for (let i = 0; i < built.meshes.length; i++) {
      const record = built.meshes[i];
      const primName = sanitizeUsdIdentifier(record.name, `mesh_${i}`, usedNames);
      primBlocks.push(emitUsdMeshPrim(record, primName));
    }

    return [
      '#usda 1.0',
      '(',
      '    defaultPrim = "World"',
      `    doc = "${title} — Generated by ${GLTF_GENERATOR}"`,
      '    metersPerUnit = 1.0',
      '    upAxis = "Y"',
      ')',
      '',
      'def Xform "World"',
      '{',
      primBlocks.join('\n\n'),
      '}',
      '',
    ].join('\n');
  });
}

/**
 * Export a scientific 3D scene as a standalone vector SVG (.svg, image/svg+xml).
 */
export function exportSceneSvg(
  specOrBuilt: SceneExportInput,
  options: RenderSvgOptions = {}
): string {
  return renderSceneToSvg(specOrBuilt, options);
}

// ---------------------------------------------------------------------------
// Canonical Format Decision Tree (§14)
// ---------------------------------------------------------------------------

export type ArtifactType =
  | 'equation'
  | 'math'
  | 'graph'
  | 'network'
  | 'chart'
  | 'plot'
  | '3d'
  | 'scene3d'
  | '3d-compact'
  | '3d-diffable'
  | '3d-production'
  | 'other';

export type TargetWorkflow =
  'compact' | 'web' | 'diffable' | 'git' | 'inspectable' | 'production' | 'physics' | 'layers';

export interface CanonicalFormatSelection {
  readonly format: 'tex' | 'dot' | 'svg' | 'glb' | 'gltf' | 'usda';
  readonly extension: '.tex' | '.dot' | '.svg' | '.glb' | '.gltf' | '.usda';
  readonly mime: string;
  readonly engine: string;
  readonly rationale: string;
}

/**
 * Select the canonical export format according to §14 of the MathTS Workbench Specification.
 */
export function selectCanonicalFormat(
  artifactType: ArtifactType,
  targetWorkflow?: TargetWorkflow
): CanonicalFormatSelection {
  switch (artifactType) {
    case 'equation':
    case 'math':
      return {
        format: 'tex',
        extension: '.tex',
        mime: 'application/x-latex',
        engine: '@danielsimonjr/mathts-expression',
        rationale: 'Symbolic math and equations export canonically to LaTeX (.tex).',
      };
    case 'graph':
    case 'network':
      return {
        format: 'dot',
        extension: '.dot',
        mime: 'text/vnd.graphviz',
        engine: '@danielsimonjr/sciengjs (@viz-js/viz)',
        rationale: '2D dependency graphs and networks export canonically to Graphviz DOT (.dot).',
      };
    case 'chart':
    case 'plot':
      return {
        format: 'svg',
        extension: '.svg',
        mime: 'image/svg+xml',
        engine: '@danielsimonjr/mathts-plot',
        rationale: '2D charts and plots export canonically to scalable SVG (.svg).',
      };
    case '3d-compact':
      return {
        format: 'glb',
        extension: '.glb',
        mime: 'model/gltf-binary',
        engine: '@danielsimonjr/fourjs-geometry',
        rationale: 'Compact web/report delivery for 3D scenes uses Binary glTF 2.0 (.glb).',
      };
    case '3d-diffable':
      return {
        format: 'gltf',
        extension: '.gltf',
        mime: 'model/gltf+json',
        engine: '@danielsimonjr/fourjs-geometry',
        rationale: 'Human-readable, Git-diffable 3D scenes use JSON glTF 2.0 (.gltf).',
      };
    case '3d-production':
      return {
        format: 'usda',
        extension: '.usda',
        mime: 'application/vnd.usd',
        engine: '@danielsimonjr/fourjs-geometry',
        rationale: 'Production rendering, physics, and layered scenes use OpenUSD ASCII (.usda).',
      };
    case '3d':
    case 'scene3d': {
      if (
        targetWorkflow === 'diffable' ||
        targetWorkflow === 'git' ||
        targetWorkflow === 'inspectable'
      ) {
        return selectCanonicalFormat('3d-diffable');
      }
      if (
        targetWorkflow === 'production' ||
        targetWorkflow === 'physics' ||
        targetWorkflow === 'layers'
      ) {
        return selectCanonicalFormat('3d-production');
      }
      return selectCanonicalFormat('3d-compact');
    }
    default:
      return {
        format: 'svg',
        extension: '.svg',
        mime: 'image/svg+xml',
        engine: '@danielsimonjr/fourjs-render-svg',
        rationale: 'General visualization fallback uses standalone vector SVG (.svg).',
      };
  }
}
