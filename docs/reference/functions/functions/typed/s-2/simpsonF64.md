# simpsonF64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/integration.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/integration.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
simpsonF64(y: Float64Array, dx = 1): number
```

**See Also:** [`gaussQuad`](../g/gaussQuad.md) · [`parallelGaussQuad`](../p-1/parallelGaussQuad.md) · [`parallelRomberg`](../p-1/parallelRomberg.md) · [`romberg`](../r-2/romberg.md) · [`simpson`](simpson.md) · [`trapz`](../t-1/trapz.md) · [`validateClosureSource`](../u-v/validateClosureSource.md)
<!-- END GENERATED -->

Simpson's 1/3 rule over a pre-computed `Float64Array` of uniformly spaced values.

## Details

- `y` — `Float64Array` of function values.
- `dx` — Uniform spacing.
- Synchronous at every size; the weighted terms sum with `pairwiseSum`.

## Examples

### Basic Examples

```ts
simpsonF64(Float64Array.of(0, 1, 4), 0.5); // => 1.3333333333333333
```

## See Also

[[`simpson`](simpson.md)](simpson.md) accepts plain arrays too.
