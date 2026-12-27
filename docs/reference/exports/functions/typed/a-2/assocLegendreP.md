# assocLegendreP

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/orthogonal-polynomials.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/orthogonal-polynomials.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
assocLegendreP(n: number, m: number, x: number, options: AssocLegendrePOptions = {}): number | number[]
```

**See Also:** [`bernstein`](../b-1/bernstein.md) · [`bernsteinMatrix`](../b-1/bernsteinMatrix.md) · [`chebyshevT`](../c-2/chebyshevT.md) · [`chebyshevU`](../c-2/chebyshevU-2.md) · [`hermiteH`](../h-2/hermiteH.md) · [`laguerreL`](../l-1/laguerreL.md) · [`legendre`](../l-2/legendre.md) · [`legendreP`](../l-2/legendreP.md)
<!-- END GENERATED -->

Associated Legendre polynomial `P_n^m(x)`.

## Details

- `n`, `m` — Degree and order.
- `x` — Point.

## Examples

### Basic Examples

```ts
assocLegendreP(2, 1, 0.5); // => -1.299038105676658
```

## See Also

[`legendreP`](../l-2/legendreP.md) is the `m = 0` case.
