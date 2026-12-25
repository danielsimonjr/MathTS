# freqspace

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-creation/ranges.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-creation/ranges.ts)

**Surfaces:** functions export

**Usage**

```ts
freqspace(n: number): number[]
freqspace(n: number, flag: 'whole'): number[]
freqspace(n: number, flag: 'meshgrid'): FreqspaceMeshgridResult
freqspace(dims: readonly [number, number]): [number[], number[]]
freqspace(dims: readonly [number, number], flag: 'meshgrid'): FreqspaceMeshgridResult
freqspace(n: number | readonly [number, number], flag?: FreqspaceFlag): number[] | [number[], number[]] | FreqspaceMeshgridResult
freqspace(n: number | readonly [number, number], flag?: FreqspaceFlag): number[] | [number[], number[]] | FreqspaceMeshgridResult
```

**See Also:** [`arange`](../a-1/arange.md) · [`geomspace`](../g/geomspace.md) · [`linspace`](../l-3/linspace.md) · [`logpts`](../l-4/logpts.md) · [`logspace`](../l-4/logspace.md)
<!-- END GENERATED -->
