# y1pZeros

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/bessel-y-derivatives-zeros.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/bessel-y-derivatives-zeros.ts)

**Surfaces:** functions export

**Usage**

```ts
y1pZeros(nt: number, options?: { complex?: false }): BesselZeroTable<number>
y1pZeros(nt: number, options: { complex: true }): BesselZeroTable<Complex>
y1pZeros(nt: number, options: BesselYZerosOptions = {}): BesselZeroTable<number> | BesselZeroTable<Complex>
```

**See Also:** [`SphericalHankelH1`](../s-1/SphericalHankelH1.md) · [`SphericalHankelH2`](../s-1/SphericalHankelH2.md) · [`wrightBessel`](../w/wrightBessel.md) · [`y0Zeros`](y0Zeros.md) · [`y1Zeros`](y1Zeros.md) · [`ynZeros`](ynZeros.md) · [`ynpZeros`](ynpZeros.md) · [`yvp`](yvp.md)
<!-- END GENERATED -->

The first `nt` zeros of the derivative `Y_1'` with the value of `Y_1` at each.

## Details

- Returns `{ zeros, values }` for `Y_1'`, the SciPy `y1p_zeros` table.
- The zeros of `Y_n'` interlace the zeros of `Y_n`: exactly one lies between two neighbouring zeros of `Y_n`, and the Newton iteration stays inside that bracket.
- `{ complex: true }` returns the complex branch above the negative real axis.

## Examples

### Basic Examples

```ts
y1pZeros(1).zeros[0]; // => 3.6830228565851773
y1pZeros(1).values[0]; // => 0.4167299281064513
```

## See Also

[`y1Zeros`](y1Zeros.md), [`ynpZeros`](ynpZeros.md).
