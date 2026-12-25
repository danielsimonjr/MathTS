# parallelRomberg

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/integration.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/integration.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
function parallelRomberg(
  f: (x: number) => number,
  a: number,
  b: number,
  tol: number = 1e-12,
  options: RombergOptions = {}
): Promise<number>;
```

**See Also:** [`gaussQuad`](../g/gaussQuad.md) · [`parallelGaussQuad`](parallelGaussQuad.md) · [`romberg`](../r-2/romberg.md) · [`simpson`](../s-2/simpson.md) · [`simpsonF64`](../s-2/simpsonF64.md) · [`trapz`](../t-1/trapz.md) · [`validateClosureSource`](../u-v/validateClosureSource.md)
<!-- END GENERATED -->
