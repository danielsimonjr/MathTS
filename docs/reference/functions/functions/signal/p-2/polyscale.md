# polyscale

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/systems/system-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/systems/system-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
polyscale(a: RealVec | VectorMatrix, alpha: number): number[]
```

**See Also:** [`eqtflength`](../e/eqtflength.md) · [`filternorm`](../f-1/filternorm.md) · [`freqs`](../f-3/freqs.md) · [`freqz_sos`](../f-3/freqz_sos.md) · [`impz`](../i-3/impz.md) · [`impzlength`](../i-3/impzlength.md) · [`isallpass`](../i-3/isallpass.md) · [`isfir`](../i-3/isfir.md)
<!-- END GENERATED -->

Scale the roots of a polynomial.

## Details

- `polyscale(a, alpha)` multiplies the coefficients by the powers of `alpha`, which scales every root by `alpha` (MATLAB `polyscale`).

## Examples

### Basic Examples

```ts
polyscale([1, 2], 0.5); // => [1, 1]
```

## See Also

[`polystab`](polystab.md) reflects roots inside the unit circle instead.
