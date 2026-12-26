# importGeometry

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-geometry/geometry-constructors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-geometry/geometry-constructors.ts)

**Surfaces:** functions export

**Usage**

```ts
importGeometry(modelOrSource: GeometryAttachableModel | string | Uint8Array | ArrayBuffer | { vertices: number[][]; triangles: Array<[number, number, number]>; }, sourceArg?: string | Uint8Array | ArrayBuffer | { vertices: number[][]; triangles: Array<[number, number, number]>; }): DiscreteGeometry
```

**See Also:** [`fegeometry`](../e-f/fegeometry.md) · [`geometryFromEdges`](geometryFromEdges.md) · [`geometryFromMesh`](geometryFromMesh.md)
<!-- END GENERATED -->

Imports a 3-D surface geometry from STL or OBJ data (MATLAB `importGeometry`).

## Details

- `importGeometry(source)` or `importGeometry(model, source)` — with a model, the geometry is attached and still returned. Sources: ASCII STL text, Binary STL (`Uint8Array`/`ArrayBuffer`), Wavefront OBJ text, or a `{ vertices, triangles }` surface-mesh descriptor.
- The result is a `DiscreteGeometry` whose boundary faces group coplanar triangles; the STL/OBJ parsing is pure string/`DataView` work with no Node builtins, so it runs in the browser.
- A unit right triangle surface imports with area `0.5`, from either a descriptor or STL text.

## Examples

### Basic Examples

```ts
const stl =
  'solid x\n facet normal 0 0 1\n  outer loop\n   vertex 0 0 0\n   vertex 1 0 0\n   vertex 0 1 0\n  endloop\n endfacet\nendsolid x\n';
const g = importGeometry(stl);
geometryArea(g).toFixed(4); // => '0.5000'
```

### Scope

```ts
const g = importGeometry({
  vertices: [
    [0, 0, 0],
    [1, 0, 0],
    [0, 1, 0],
  ],
  triangles: [[0, 1, 2]],
});
g.kind; // => 'DiscreteGeometry'
```

## See Also

[`fegeometry`](../e-f/fegeometry.md) for the general source dispatcher, and [`geometryFromMesh`](geometryFromMesh.md) for raw arrays.
