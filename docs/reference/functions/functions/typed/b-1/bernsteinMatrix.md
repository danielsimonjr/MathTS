# bernsteinMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/orthogonal-polynomials.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/orthogonal-polynomials.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
bernsteinMatrix(n: number): number[][]
bernsteinMatrix(n: number, t: readonly number[] | Float64Array): number[][]
bernsteinMatrix(n: number, t: string | readonly string[]): string[][]
bernsteinMatrix(n: number, t?: readonly number[] | Float64Array | string | readonly string[]): number[][] | string[][]
```

**See Also:** [`assocLegendreP`](../a-2/assocLegendreP.md) · [`bernstein`](bernstein.md) · [`chebyshevT`](../c-2/chebyshevT.md) · [`chebyshevU`](../c-2/chebyshevU-2.md) · [`hermiteH`](../h-2/hermiteH.md) · [`laguerreL`](../l-1/laguerreL.md) · [`legendre`](../l-2/legendre.md) · [`legendreP`](../l-2/legendreP.md)
<!-- END GENERATED -->

Bernstein basis matrix row per parameter value.

## Details

- `n` — Degree; the row has `n + 1` basis columns.
- `t` — Numeric array of parameter values; each row holds `B_{0..n}(t)`.

## Examples

### Basic Examples

```ts
bernsteinMatrix(2, [0.5]); // => [[0.25, 0.5, 0.25]]
```

## See Also

[[`bernstein`](bernstein.md)](bernstein.md) for one basis.
