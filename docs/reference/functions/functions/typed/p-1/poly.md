# poly

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/roots.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/roots.ts)

**Surfaces:** functions export

**Usage**

```ts
poly(seqOrMatrix: readonly number[] | Float64Array): number[]
poly(seqOrMatrix: NativeMatrixInput<readonly number[][]>): number[]
poly(seqOrMatrix: ScalarVectorInput | NativeMatrixInput<readonly number[][]>): number[] | Complex[]
poly(seqOrMatrix: ScalarVectorInput | NativeMatrixInput<readonly number[][]>): number[] | Complex[]
```

**See Also:** [`polyeig`](../p-2/polyeig.md) · [`polyfromroots`](../p-2/polyfromroots.md) · [`polyroots`](../p-3/polyroots.md) · [`roots`](../r-2/roots.md)
<!-- END GENERATED -->

Characteristic coefficients of a polynomial with the given roots, ascending order.

## Details

- [`roots`](../r-2/roots.md) — Roots array; the product `(x - r1)*(x - r2)*...` expands ascending.

## Examples

### Basic Examples

```ts
poly([1, 2, 3]); // => [1, -6, 11, -6]
```

## See Also

[[`polyfromroots`](../p-2/polyfromroots.md)](../p-2/polyfromroots.md) is the NumPy-spelled equivalent.
