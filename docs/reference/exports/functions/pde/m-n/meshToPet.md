# meshToPet

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-mesh/mesh-quality.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-mesh/mesh-quality.ts)

**Surfaces:** functions export

**Usage**

```ts
meshToPet(mesh: FEMesh): [p: number[][], e: number[][], t: number[][]]
```

**See Also:** [`meshQuality`](meshQuality.md)
<!-- END GENERATED -->

Extracts the classic `{ p, e, t }` matrices from an `FEMesh`.

## Details

- `meshToPet(mesh)` returns the three matrices as the tuple `p`, `e`, `t` — the same layout [`initmesh`](../g-l/initmesh.md) produces, so legacy code paths consume both interchangeably.
- `p` holds one column per node, `e` one per boundary edge segment, and `t` one per element with its subdomain column.

## Examples

### Basic Examples

```ts
const g = fegeometry({ shape: 'rectangle', x: [0, 2], y: [0, 1] });
const mesh = generateMesh(g, { GeometricOrder: 'linear' });
meshToPet(mesh).length; // => 3
```

## See Also

[`initmesh`](../g-l/initmesh.md), and [`findNodes`](../e-f/findNodes.md) runs on the same mesh object.
