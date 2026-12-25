# polystab

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/systems/system-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/systems/system-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
polystab(a: RealVec | VectorMatrix): number[]
```

**See Also:** [`eqtflength`](../e/eqtflength.md) · [`filternorm`](../f-1/filternorm.md) · [`freqs`](../f-3/freqs.md) · [`freqz_sos`](../f-3/freqz_sos.md) · [`impz`](../i-3/impz.md) · [`impzlength`](../i-3/impzlength.md) · [`isallpass`](../i-3/isallpass.md) · [`isfir`](../i-3/isfir.md)
<!-- END GENERATED -->

Stabilize a polynomial.

## Details

- `polystab(a)` reflects every root outside the unit circle to its reciprocal and keeps the leading coefficient, matching MATLAB `polystab`.

## Examples

### Basic Examples

```ts
polystab([1, 4, 2]); // => [1, 0.8786796564403574, 0.17157287525380988]
```

## See Also

[`iirdesign`](../i-1/iirdesign.md) stabilizes its Gauss-Newton candidates with it.
