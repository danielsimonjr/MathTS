# gaussQuad

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/integration.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/integration.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
gaussQuad(f: (x: number) => number, a: number, b: number, n: number = 5, order: number = 5, options: GaussQuadOptions = {}): number
```

**See Also:** [`parallelGaussQuad`](../p-1/parallelGaussQuad.md) · [`parallelRomberg`](../p-1/parallelRomberg.md) · [`romberg`](../r-2/romberg.md) · [`simpson`](../s-2/simpson.md) · [`simpsonF64`](../s-2/simpsonF64.md) · [`trapz`](../t-1/trapz.md) · [`validateClosureSource`](../u-v/validateClosureSource.md)
<!-- END GENERATED -->

Gauss-Legendre quadrature; composite form for 64 or more sub-intervals.

## Details

- `f` — Integrand callable.
- `a`, `b` — Integration bounds.
- `n` — Sub-interval count, [`order`](../o/order.md) — Quadrature order (default 5, 2-5 serial).

## Examples

### Basic Examples

```ts
gaussQuad((x) => x * x, 0, 1, 3); // => 0.33333333333333337
gaussQuad(Math.sin, 0, Math.PI, 64); // => 2
```

## See Also

[[`romberg`](../r-2/romberg.md)](../r-2/romberg.md) adapts instead, [`parallelGaussQuad`](../p-1/parallelGaussQuad.md) fans out.
