# parallelGaussQuad

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/integration.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/integration.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
function parallelGaussQuad(
  f: (x: number) => number,
  a: number,
  b: number,
  n: number = 5,
  order: number = 5,
  options: GaussQuadOptions = {}
): Promise<number>;
```

**See Also:** [`gaussQuad`](../g/gaussQuad.md) · [`parallelRomberg`](parallelRomberg.md) · [`romberg`](../r-2/romberg.md) · [`simpson`](../s-2/simpson.md) · [`simpsonF64`](../s-2/simpsonF64.md) · [`trapz`](../t-1/trapz.md) · [`validateClosureSource`](../u-v/validateClosureSource.md)
<!-- END GENERATED -->

Gauss-Legendre quadrature with optional worker fan-out.

## Details

- `f`, `a`, `b`, `n`, [`order`](../o/order.md) — As `gaussQuad`; `options.workerCount > 1` divides `[a, b]` into equal sub-domains and sends one worker task each.
- The integrand must obey the closure-stringification contract (`validateClosureSource`); otherwise, or without a ready pool, the synchronous `gaussQuad` result returns.
- Returns a `Promise<number>`.

## Examples

### Basic Examples

```ts
// `await parallelGaussQuad((x) => Math.sin(x), 0, Math.PI, 64, 5, { workerCount: 4 })` gives about 2.
```

## See Also

[`gaussQuad`](../g/gaussQuad.md) is the synchronous form.
