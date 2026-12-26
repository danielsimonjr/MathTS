# y1Zeros

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/bessel-y-derivatives-zeros.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/bessel-y-derivatives-zeros.ts)

**Surfaces:** functions export

**Usage**

```ts
y1Zeros(nt: number, options?: { complex?: false }): BesselZeroTable<number>
y1Zeros(nt: number, options: { complex: true }): BesselZeroTable<Complex>
y1Zeros(nt: number, options: BesselYZerosOptions = {}): BesselZeroTable<number> | BesselZeroTable<Complex>
```

**See Also:** [`SphericalHankelH1`](../s-1/SphericalHankelH1.md) · [`SphericalHankelH2`](../s-1/SphericalHankelH2.md) · [`wrightBessel`](../w/wrightBessel.md) · [`y0Zeros`](y0Zeros.md) · [`y1pZeros`](y1pZeros.md) · [`ynZeros`](ynZeros.md) · [`ynpZeros`](ynpZeros.md) · [`yvp`](yvp.md)
<!-- END GENERATED -->

The first `nt` zeros of `Y_1` with the derivative value at each.

## Details

- Returns `{ zeros, values }` for `Y_1`, with `values` the derivative `Y_1'` at each zero, like `y0Zeros` does for order 0.
- `{ complex: true }` returns the complex zeros with a positive imaginary part; the first of them is close to `-0.5 + 0.79i` after refinement.

## Examples

### Basic Examples

```ts
y1Zeros(1).zeros[0]; // => 2.197141326031017
y1Zeros(1).values[0]; // => 0.5207864124022675
```

## See Also

[`y0Zeros`](y0Zeros.md), [`y1pZeros`](y1pZeros.md).
