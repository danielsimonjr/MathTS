# polyfromroots

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/roots.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/roots.ts)

**Surfaces:** functions export

**Usage**

```ts
polyfromroots(rootValues: readonly number[] | Float64Array): number[]
polyfromroots(rootValues: ScalarVectorInput): number[] | Complex[]
polyfromroots(rootValues: ScalarVectorInput): number[] | Complex[]
```

**See Also:** [`poly`](../p-1/poly.md) · [`polyeig`](polyeig.md) · [`polyroots`](../p-3/polyroots.md) · [`roots`](../r-2/roots.md)
<!-- END GENERATED -->

Polynomial coefficients from roots, ascending order (`numpy.polynomial.polynomial.polyfromroots`).

## Details

- [`roots`](../r-2/roots.md) — Roots array; real and complex roots allowed.

## Examples

### Basic Examples

```ts
polyfromroots([-1, 1]); // => [-1, 0, 1]
```

## See Also

[[`poly`](../p-1/poly.md)](../p-1/poly.md) is the MATLAB-spelled form, [[`roots`](../r-2/roots.md)](../r-2/roots.md) inverts it.
