import assert from 'node:assert/strict';
import test from 'node:test';
import { CANONICAL_EXPORT_FORMATS } from './fourjs-shell.mjs';
import {
  GLTF_GENERATOR,
  exportSceneGlb,
  exportSceneGltf,
  exportSceneSvg,
  exportSceneUsda,
  selectCanonicalFormat,
} from './scene-export.mjs';
import { buildScientificScene, type Scene3DSpec } from './scene3d.mjs';

function sampleSurfaceSpec(n = 12): Scene3DSpec {
  const x = Array.from({ length: n }, (_, i) => -1 + (2 * i) / (n - 1));
  const y = Array.from({ length: n }, (_, j) => -1 + (2 * j) / (n - 1));
  const z = new Float64Array(n * n);
  for (let iy = 0; iy < n; iy++) {
    for (let ix = 0; ix < n; ix++) {
      z[iy * n + ix] = Math.cos(x[ix] * 2) * Math.sin(y[iy] * 2);
    }
  }
  return {
    kind: 'surface',
    title: 'Harmonic <Surface> & Plot',
    x,
    y,
    z,
    colormap: 'viridis',
    axes: true,
  };
}

test('exportSceneGltf produces valid glTF 2.0 JSON with base64 buffer and exact accessor bounds', () => {
  const built = buildScientificScene(sampleSurfaceSpec(10));
  try {
    const gltfText = exportSceneGltf(built);
    const doc = JSON.parse(gltfText) as {
      asset: { version: string; generator: string };
      scenes: { nodes: number[] }[];
      nodes: { name?: string; mesh?: number; camera?: number }[];
      meshes: { primitives: { attributes: Record<string, number>; indices?: number }[] }[];
      accessors: {
        bufferView: number;
        componentType: number;
        count: number;
        type: string;
        min?: number[];
        max?: number[];
      }[];
      bufferViews: { buffer: number; byteOffset: number; byteLength: number }[];
      buffers: { byteLength: number; uri: string }[];
      materials: unknown[];
    };

    assert.equal(doc.asset.version, '2.0');
    assert.equal(doc.asset.generator, GLTF_GENERATOR);
    assert.ok(doc.scenes.length >= 1);
    assert.ok(doc.nodes.length >= 2);
    assert.ok(doc.meshes.length >= 1);
    assert.ok(doc.materials.length >= 1);
    assert.equal(doc.buffers.length, 1);
    assert.ok(doc.buffers[0].uri.startsWith('data:application/octet-stream;base64,'));

    // Decode base64 buffer and verify byte length & first POSITION accessor
    const b64 = doc.buffers[0].uri.slice('data:application/octet-stream;base64,'.length);
    const bin = Buffer.from(b64, 'base64');
    assert.equal(bin.byteLength, doc.buffers[0].byteLength);

    const posAccessorIdx = doc.meshes[0].primitives[0].attributes.POSITION;
    const posAccessor = doc.accessors[posAccessorIdx];
    assert.equal(posAccessor.type, 'VEC3');
    assert.equal(posAccessor.componentType, 5126); // FLOAT
    assert.equal(posAccessor.count, 100);
    assert.ok(Array.isArray(posAccessor.min) && posAccessor.min.length === 3);
    assert.ok(Array.isArray(posAccessor.max) && posAccessor.max.length === 3);

    // Compare decoded Float32Array positions against FourJS BufferGeometry
    const view = doc.bufferViews[posAccessor.bufferView];
    const decoded = new Float32Array(
      bin.buffer,
      bin.byteOffset + view.byteOffset,
      posAccessor.count * 3
    );
    const original = built.meshes[0].geometry.positions;
    assert.equal(decoded.length, original.length);
    for (let i = 0; i < original.length; i++) {
      assert.ok(Math.abs(decoded[i] - original[i]) < 1e-6);
    }
  } finally {
    built.dispose();
  }
});

test('exportSceneGlb emits valid 12-byte header, 4-byte aligned JSON + BIN chunks, and round-trips cleanly', () => {
  const built = buildScientificScene(sampleSurfaceSpec(12));
  try {
    const glb = exportSceneGlb(built);
    assert.ok(glb instanceof Uint8Array);
    assert.equal(glb.byteLength % 4, 0, 'GLB total byteLength must be 4-byte aligned');

    const dv = new DataView(glb.buffer, glb.byteOffset, glb.byteLength);
    // 12-byte GLB header
    assert.equal(dv.getUint32(0, true), 0x46546c67, 'GLB magic must be "glTF"');
    assert.equal(dv.getUint32(4, true), 2, 'GLB version must be 2');
    assert.equal(dv.getUint32(8, true), glb.byteLength, 'GLB header length must match byteLength');

    // JSON chunk
    const jsonChunkLen = dv.getUint32(12, true);
    const jsonChunkType = dv.getUint32(16, true);
    assert.equal(jsonChunkType, 0x4e4f534a, 'First chunk type must be JSON');
    assert.equal(jsonChunkLen % 4, 0, 'JSON chunk length must be 4-byte aligned');
    const jsonText = new TextDecoder().decode(glb.subarray(20, 20 + jsonChunkLen)).trimEnd();
    const doc = JSON.parse(jsonText) as {
      asset: { version: string; generator: string };
      meshes: { primitives: { attributes: Record<string, number> }[] }[];
      accessors: { bufferView: number; count: number }[];
      bufferViews: { byteOffset: number; byteLength: number }[];
    };
    assert.equal(doc.asset.version, '2.0');
    assert.equal(doc.asset.generator, GLTF_GENERATOR);

    // BIN chunk
    const binHeaderOffset = 20 + jsonChunkLen;
    const binChunkLen = dv.getUint32(binHeaderOffset, true);
    const binChunkType = dv.getUint32(binHeaderOffset + 4, true);
    assert.equal(binChunkType, 0x004e4942, 'Second chunk type must be BIN');
    assert.equal(binChunkLen % 4, 0, 'BIN chunk length must be 4-byte aligned');
    assert.equal(binHeaderOffset + 8 + binChunkLen, glb.byteLength);

    // Round-trip verify first 3 vertices from BIN chunk
    const posAcc = doc.accessors[doc.meshes[0].primitives[0].attributes.POSITION];
    const bv = doc.bufferViews[posAcc.bufferView];
    const binStart = binHeaderOffset + 8 + bv.byteOffset;
    const orig = built.meshes[0].geometry.positions;
    for (let i = 0; i < 9; i++) {
      const value = dv.getFloat32(binStart + i * 4, true);
      assert.ok(Math.abs(value - orig[i]) < 1e-6);
    }
  } finally {
    built.dispose();
  }
});

test('exportSceneUsda emits valid OpenUSD ASCII with Mesh and BasisCurves prims', () => {
  const usda = exportSceneUsda(sampleSurfaceSpec(6));
  assert.ok(usda.startsWith('#usda 1.0\n'));
  assert.match(usda, /upAxis = "Y"/);
  assert.match(usda, /metersPerUnit = 1\.0/);
  assert.match(usda, /def Xform "World"/);
  assert.match(usda, /def Mesh "/);
  assert.match(usda, /float3\[\] extent = \[/);
  assert.match(usda, /int\[\] faceVertexCounts = \[3,/);
  assert.match(usda, /int\[\] faceVertexIndices = \[/);
  assert.match(usda, /point3f\[\] points = \[/);
  assert.match(usda, /normal3f\[\] normals = \[/);
  assert.match(usda, /color3f\[\] primvars:displayColor = \[/);
  // Axes overlay exports as BasisCurves
  assert.match(usda, /def BasisCurves "coordinate_axes"/);
});

test('exportSceneSvg emits clean escaped standalone SVG with no scripts', () => {
  const svg = exportSceneSvg(sampleSurfaceSpec(8), { width: 512, height: 384 });
  assert.ok(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"'));
  assert.ok(svg.includes('viewBox="0 0 512 384"'));
  assert.ok(svg.includes('&lt;Surface&gt; &amp; Plot'), 'Title must be XML-escaped');
  assert.doesNotMatch(svg, /<script/i);
});

test('selectCanonicalFormat implements §14 decision tree accurately', () => {
  assert.equal(selectCanonicalFormat('equation').extension, '.tex');
  assert.equal(selectCanonicalFormat('equation').mime, 'application/x-latex');

  assert.equal(selectCanonicalFormat('graph').extension, '.dot');
  assert.equal(selectCanonicalFormat('graph').mime, 'text/vnd.graphviz');

  assert.equal(selectCanonicalFormat('chart').extension, '.svg');
  assert.equal(selectCanonicalFormat('chart').mime, 'image/svg+xml');

  assert.equal(selectCanonicalFormat('3d-compact').extension, '.glb');
  assert.equal(selectCanonicalFormat('3d-compact').mime, 'model/gltf-binary');

  assert.equal(selectCanonicalFormat('3d-diffable').extension, '.gltf');
  assert.equal(selectCanonicalFormat('3d-diffable').mime, 'model/gltf+json');

  assert.equal(selectCanonicalFormat('3d-production').extension, '.usda');
  assert.equal(selectCanonicalFormat('3d-production').mime, 'application/vnd.usd');

  assert.equal(selectCanonicalFormat('3d', 'web').extension, '.glb');
  assert.equal(selectCanonicalFormat('3d', 'git').extension, '.gltf');
  assert.equal(selectCanonicalFormat('3d', 'physics').extension, '.usda');
  assert.equal(selectCanonicalFormat('other').extension, '.svg');
});

test('CANONICAL_EXPORT_FORMATS exposes all 13 Workbench export targets', () => {
  const ids = new Set(CANONICAL_EXPORT_FORMATS.map((f) => f.id));
  for (const required of [
    'html',
    'tex',
    'tex-fragment',
    'pdf',
    'ipynb',
    'json',
    'lean',
    'dot',
    'mmd',
    'gltf',
    'glb',
    'usda',
    'svg',
  ] as const) {
    assert.ok(ids.has(required), `Missing canonical export format: ${required}`);
  }
});
