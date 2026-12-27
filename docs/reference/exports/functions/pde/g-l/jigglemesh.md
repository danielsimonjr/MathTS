# jigglemesh

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-mesh/mesh-jiggle.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-mesh/mesh-jiggle.ts)

**Surfaces:** functions export

**Usage**

```ts
jigglemesh(mesh: FEMesh, options?: PDEJiggleOptions): FEMesh
jigglemesh(p: number[][], e: number[][], t: number[][], options?: PDEJiggleOptions): number[][]
jigglemesh(pOrMesh: FEMesh | number[][], eOrOpts?: number[][] | PDEJiggleOptions, tArg?: number[][], optionsArg?: PDEJiggleOptions): FEMesh | number[][]
```

<!-- END GENERATED -->

Laplacian smoothing of interior mesh nodes (MATLAB `jigglemesh`).

## Details

- `jigglemesh(mesh, options?)` relaxes the interior nodes toward their centroids while keeping boundary and subdomain-interface nodes fixed, and returns a new `FEMesh`; `jigglemesh(p, e, t, options?)` does the same on the classic matrices and returns the smoothed `2 × Np` coordinate rows.
- [`meshQuality`](../m-n/meshQuality.md) before and after reports the improvement.

## Examples

### Basic Examples

```ts
const g = fegeometry({ shape: 'rectangle', x: [0, 2], y: [0, 1] });
const m2 = jigglemesh(generateMesh(g, { GeometricOrder: 'linear' }));
m2.Nodes.length; // => 2
```

## See Also

[`generateMesh`](generateMesh.md), [`refinemesh`](../p-r/refinemesh.md), and [`meshQuality`](../m-n/meshQuality.md).
