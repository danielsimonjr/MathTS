import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildScientificScene,
  negotiateBackend,
  renderSceneToSvg,
  type Scene3DSpec,
} from './scene3d.mjs';

function makeSurfaceSpec(nx: number, ny: number, wireframe = false): Scene3DSpec {
  const x = Array.from({ length: nx }, (_, i) => -2 + (4 * i) / (nx - 1));
  const y = Array.from({ length: ny }, (_, j) => -2 + (4 * j) / (ny - 1));
  const z = new Float64Array(nx * ny);
  for (let iy = 0; iy < ny; iy++) {
    for (let ix = 0; ix < nx; ix++) {
      const r = Math.hypot(x[ix], y[iy]);
      z[iy * nx + ix] = r < 1e-6 ? 1 : Math.sin(r * 2) / (r * 2);
    }
  }
  return {
    kind: 'surface',
    title: 'Sinc wave',
    x,
    y,
    z,
    colormap: 'viridis',
    wireframe,
    axes: true,
    grid: true,
  };
}

test('negotiateBackend falls back gracefully to svg in headless Node', async () => {
  const auto = await negotiateBackend();
  assert.equal(auto.backend, 'svg');
  assert.ok(auto.supported.includes('svg'));

  const prefGpu = await negotiateBackend({ preferred: 'webgpu' });
  assert.equal(prefGpu.backend, 'svg');
  assert.match(prefGpu.reason, /fell back/i);

  const prefSvg = await negotiateBackend('svg');
  assert.equal(prefSvg.backend, 'svg');
  assert.match(prefSvg.reason, /preferred/i);
});

test('surface builder produces exact vertex/triangle counts, unit normals, and overlays', () => {
  const built = buildScientificScene(makeSurfaceSpec(50, 50, true));
  try {
    const surface = built.meshes.find((m) => m.kind === 'surface');
    assert.ok(surface, 'Expected primary surface mesh');
    assert.equal(surface.geometry.vertexCount, 50 * 50);
    assert.equal(surface.geometry.drawCount / 3, 49 * 49 * 2);

    // Every normal must be unit length (required by shading & glTF)
    const normals = surface.geometry.normals;
    assert.ok(normals, 'Surface must have normals');
    for (let i = 0; i < normals.length; i += 3) {
      const len = Math.hypot(normals[i], normals[i + 1], normals[i + 2]);
      assert.ok(Math.abs(len - 1) < 1e-3, `Non-unit normal length: ${len}`);
    }

    // Vertex colors must be clamped to [0, 1]
    const colors = surface.geometry.colors;
    assert.ok(colors, 'Surface must have vertex colors');
    for (let i = 0; i < colors.length; i++) {
      assert.ok(colors[i] >= 0 && colors[i] <= 1, `Out-of-range color component: ${colors[i]}`);
    }

    // Bounds & overlays
    assert.ok(built.bounds.min[0] <= -1.99 && built.bounds.max[0] >= 1.99);
    assert.ok(built.bounds.radius > 1);
    assert.ok(built.meshes.some((m) => m.kind === 'wireframe'));
    assert.ok(built.meshes.some((m) => m.kind === 'axes'));
    assert.ok(built.meshes.some((m) => m.kind === 'grid'));
  } finally {
    built.dispose();
  }
});

test('a warm 50x50 surface with wireframe has a median build time below 20 ms', (t) => {
  const spec = makeSurfaceSpec(50, 50, true);
  const measure = () => {
    const scene = buildScientificScene(spec);
    try {
      assert.equal(
        scene.meshes.find((mesh) => mesh.kind === 'surface')?.geometry.vertexCount,
        2500
      );
      assert.ok(scene.meshes.some((mesh) => mesh.kind === 'wireframe'));
      const ms = scene.stats.buildMs;
      assert.ok(Number.isFinite(ms) && ms > 0);
      return ms;
    } finally {
      scene.dispose();
    }
  };
  // Exercise the same geometry and overlays during warm-up and measurement.
  // Keep the shared runner's occasional scheduling pauses visible in the samples.
  for (let i = 0; i < 5; i++) measure();
  const samples = Array.from({ length: 9 }, measure);
  const median = [...samples].sort((a, b) => a - b)[4];
  t.diagnostic(
    `50x50 median ${median.toFixed(2)} ms, samples in ms: ${samples.map((n) => n.toFixed(2)).join(', ')}`
  );
  assert.ok(median < 20, `50x50 median build took ${median.toFixed(2)} ms (limit 20 ms)`);
});

test('parametric builder constructs torus surface from 2D sampled grids', () => {
  const nu = 16;
  const nv = 12;
  const R = 2;
  const r = 0.6;
  const x: number[][] = [];
  const y: number[][] = [];
  const z: number[][] = [];
  for (let i = 0; i < nu; i++) {
    const u = (i / (nu - 1)) * Math.PI * 2;
    const rx: number[] = [];
    const ry: number[] = [];
    const rz: number[] = [];
    for (let j = 0; j < nv; j++) {
      const v = (j / (nv - 1)) * Math.PI * 2;
      rx.push((R + r * Math.cos(v)) * Math.cos(u));
      ry.push(r * Math.sin(v));
      rz.push((R + r * Math.cos(v)) * Math.sin(u));
    }
    x.push(rx);
    y.push(ry);
    z.push(rz);
  }

  const built = buildScientificScene({
    kind: 'parametric',
    title: 'Torus',
    x,
    y,
    z,
    colormap: 'plasma',
  });
  try {
    assert.equal(built.stats.vertices, nu * nv);
    assert.equal(built.stats.triangles, (nu - 1) * (nv - 1) * 2);
    assert.ok(Math.abs(built.bounds.max[0] - (R + r)) < 0.05);
    assert.ok(Math.abs(built.bounds.max[1] - r) < 0.05);
  } finally {
    built.dispose();
  }
});

test('curve3d builder supports both polyline and 3D tube mesh modes', () => {
  const pts: [number, number, number][] = Array.from({ length: 40 }, (_, i) => {
    const t = (i / 39) * Math.PI * 4;
    return [Math.cos(t), t * 0.25, Math.sin(t)];
  });

  const polyline = buildScientificScene({
    kind: 'curve3d',
    points: pts,
    colormap: 'coolwarm',
  });
  try {
    assert.equal(polyline.meshes[0].geometry.mode, 'lines');
    assert.equal(polyline.stats.lines, 39);
  } finally {
    polyline.dispose();
  }

  const tube = buildScientificScene({
    kind: 'curve3d',
    points: pts,
    radius: 0.08,
    radialSegments: 8,
    color: '#174fc2',
  });
  try {
    assert.equal(tube.meshes[0].geometry.mode, 'triangles');
    assert.equal(tube.stats.vertices, 40 * 8);
    assert.equal(tube.stats.triangles, 39 * 8 * 2);
  } finally {
    tube.dispose();
  }
});

test('vectorField builder creates merged arrow geometry colored by magnitude', () => {
  const origins: [number, number, number][] = [];
  const directions: [number, number, number][] = [];
  for (let x = -1; x <= 1; x++) {
    for (let z = -1; z <= 1; z++) {
      origins.push([x, 0, z]);
      directions.push([-z, 0.5, x]);
    }
  }

  const built = buildScientificScene({
    kind: 'vectorField',
    origins,
    directions,
    scale: 0.6,
    colormap: 'viridis',
    colorByMagnitude: true,
  });
  try {
    assert.equal(built.meshes.length, 1);
    assert.equal(built.meshes[0].kind, 'vectors');
    // 9 arrows * 19 vertices/arrow, 9 arrows * 18 triangles/arrow
    assert.equal(built.stats.vertices, 9 * 19);
    assert.equal(built.stats.triangles, 9 * 18);
  } finally {
    built.dispose();
  }
});

test('tensorGlyph builder eigendecomposes 3x3 symmetric tensors into oriented ellipsoids', () => {
  const built = buildScientificScene({
    kind: 'tensorGlyph',
    centers: [
      [0, 0, 0],
      [3, 0, 0],
    ],
    tensors: [
      // Diagonal tensor (eigenvalues 2, 1, 0.5)
      [2, 0, 0, 0, 1, 0, 0, 0, 0.5],
      // Symmetric Voigt form [xx, yy, zz, xy, xz, yz]
      [1.5, 1.0, 0.5, 0.4, 0.1, -0.2],
    ],
    scale: 0.5,
    segments: 8,
    showPrincipalAxes: true,
  });
  try {
    const glyph = built.meshes.find((m) => m.kind === 'glyph');
    const axes = built.meshes.find((m) => m.kind === 'axes');
    assert.ok(glyph, 'Expected tensor glyph mesh');
    assert.ok(axes, 'Expected principal axes overlay');
    assert.ok(built.stats.triangles > 0);
    // First ellipsoid at origin has max semi-axis 2 * 0.5 = 1 along X
    assert.ok(built.bounds.min[0] <= -0.95 && built.bounds.max[0] >= 3.5);
  } finally {
    built.dispose();
  }
});

test('spacetime builder generates Minkowski light cones and worldlines', () => {
  const built = buildScientificScene({
    kind: 'spacetime',
    title: 'Minkowski Light Cone',
    tMin: -2,
    tMax: 2,
    c: 1,
    worldlines: [
      {
        name: 'boosted',
        points: [
          [-0.8, -2, 0],
          [0, 0, 0],
          [0.8, 2, 0],
        ],
        color: '#006f5d',
      },
    ],
    grid: true,
  });
  try {
    assert.ok(built.meshes.some((m) => m.kind === 'spacetime'));
    assert.ok(built.meshes.some((m) => m.kind === 'curve'));
    assert.ok(built.bounds.min[1] <= -1.99 && built.bounds.max[1] >= 1.99);
  } finally {
    built.dispose();
  }
});

test('renderSceneToSvg projects 3D scene headlessly without scripts', () => {
  const svg = renderSceneToSvg(makeSurfaceSpec(8, 8), { width: 400, height: 300 });
  assert.ok(svg.startsWith('<svg '));
  assert.ok(svg.endsWith('</svg>'));
  assert.match(svg, /viewBox="0 0 400 300"/);
  assert.match(svg, /<polygon /);
  assert.doesNotMatch(svg, /<script/i);
});

test('builders reject malformed declarative inputs cleanly', () => {
  assert.throws(
    () => buildScientificScene({ kind: 'surface', x: [0], y: [0, 1], z: [[0], [1]] }),
    /at least 2/i
  );
  assert.throws(
    () => buildScientificScene({ kind: 'curve3d', points: [[0, 0, 0]] }),
    /at least 2/i
  );
  assert.throws(
    () =>
      buildScientificScene({
        kind: 'vectorField',
        origins: [[0, 0, 0]],
        directions: [[0, 0, 0]],
      }),
    /non-zero/i
  );
  assert.throws(
    () =>
      buildScientificScene({
        kind: 'tensorGlyph',
        centers: [[0, 0, 0]],
        tensors: [[1, 2, 3]],
      }),
    /9 \(3x3\) or 6/i
  );
});
