# y0Zeros

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/bessel-y-derivatives-zeros.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/bessel-y-derivatives-zeros.ts)

**Surfaces:** functions export

**Usage**

```ts
y0Zeros(nt: number, options?: { complex?: false }): BesselZeroTable<number>
y0Zeros(nt: number, options: { complex: true }): BesselZeroTable<Complex>
y0Zeros(nt: number, options: BesselYZerosOptions = {}): BesselZeroTable<number> | BesselZeroTable<Complex>
```

**See Also:** [`SphericalHankelH1`](../s-1/SphericalHankelH1.md) · [`SphericalHankelH2`](../s-1/SphericalHankelH2.md) · [`wrightBessel`](../w/wrightBessel.md) · [`y1Zeros`](y1Zeros.md) · [`y1pZeros`](y1pZeros.md) · [`ynZeros`](ynZeros.md) · [`ynpZeros`](ynpZeros.md) · [`yvp`](yvp.md)
<!-- END GENERATED -->

The first `nt` zeros of `Y_0` with the derivative value at each.

## Details

- Returns `{ zeros, values }`: `zeros` the first `nt` positive real zeros of `Y_0`, `values` the derivative `Y_0'` at each.
- This is `scipy.special.y0_zeros`, but the sign of the SciPy value has been corrected: SciPy documents `Y_0'(z)` and computes `Y_1(z)`, so the value here is the positive one that `Y_0'` really takes.
- `{ complex: true }` returns the complex zeros with a positive imaginary part instead, above the negative real axis; the conjugates are zeros on the other side of the branch cut.

## Examples

### Basic Examples

```ts
y0Zeros(2).zeros[0]; // => 0.8935769662791675
y0Zeros(2).zeros[1]; // => 3.9576784193148584
y0Zeros(2).values[0]; // => 0.8794208024971949
```

### Scope

```ts
y0Zeros(1, { complex: true }).zeros[0].re; // => -2.403016631993776
```

## See Also

[`y1Zeros`](y1Zeros.md), [`ynZeros`](ynZeros.md).
