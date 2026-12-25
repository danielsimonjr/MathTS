# polytrim

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/power-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/power-series.ts)

**Surfaces:** functions export

**Usage**

```ts
polytrim(c: readonly number[] | Float64Array, tol?: number): number[]
polytrim(c: VectorMatrix, tol?: number): OutputMatrix
polytrim(c: RealVectorInput, tol = 0): number[] | OutputMatrix
```

**See Also:** [`conv`](../c-3/conv.md) · [`deconv`](../d-1/deconv.md) · [`polycompanion`](../p-2/polycompanion.md) · [`polydiv`](../p-2/polydiv.md) · [`polyint`](../p-2/polyint.md) · [`polyline`](../p-2/polyline.md) · [`polymulx`](../p-2/polymulx.md) · [`polypow`](../p-2/polypow.md)
<!-- END GENERATED -->

Trim trailing (high-end) coefficients below a tolerance.

## Details

- `c` — Coefficient array.
- `tol` — Trim tolerance (default 0).

## Examples

### Basic Examples

```ts
polytrim([1, 2, 0]); // => [1, 2]
```

## See Also

[`coefficientList`](../c-3/coefficientList.md) normalizes the same way in the CAS layer.
