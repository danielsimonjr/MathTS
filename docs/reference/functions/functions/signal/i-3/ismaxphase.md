# ismaxphase

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/systems/system-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/systems/system-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
ismaxphase(b: RealVec | VectorMatrix, a: RealVec | VectorMatrix = [1], tol = Math.pow(Number.EPSILON, 2 / 3)): boolean
```

**See Also:** [`eqtflength`](../e/eqtflength.md) · [`filternorm`](../f-1/filternorm.md) · [`freqs`](../f-3/freqs.md) · [`freqz_sos`](../f-3/freqz_sos.md) · [`impz`](impz.md) · [`impzlength`](impzlength.md) · [`isallpass`](isallpass.md) · [`isfir`](isfir.md)
<!-- END GENERATED -->

Whether a filter is maximum phase.

## Details

- `ismaxphase(b, a, tol?)` holds when the filter is stable with all zeros outside or on the unit circle and no zeros at the origin (MATLAB `ismaxphase`).

## Examples

### Basic Examples

```ts
ismaxphase([1, 3], [1, -0.5]); // => true
```

## See Also

[`isminphase`](isminphase.md) is the inside-the-circle mirror case.
