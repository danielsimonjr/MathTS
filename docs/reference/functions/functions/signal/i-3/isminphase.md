# isminphase

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/systems/system-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/systems/system-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
isminphase(b: RealVec | VectorMatrix, a: RealVec | VectorMatrix = [1], tol = Math.pow(Number.EPSILON, 2 / 3)): boolean
```

**See Also:** [`eqtflength`](../e/eqtflength.md) · [`filternorm`](../f-1/filternorm.md) · [`freqs`](../f-3/freqs.md) · [`freqz_sos`](../f-3/freqz_sos.md) · [`impz`](impz.md) · [`impzlength`](impzlength.md) · [`isallpass`](isallpass.md) · [`isfir`](isfir.md)
<!-- END GENERATED -->

Whether a filter is minimum phase.

## Details

- `isminphase(b, a, tol?)` holds when the filter is causal and stable with all zeros inside or on the unit circle and no pure leading delay (MATLAB `isminphase`).

## Examples

### Basic Examples

```ts
isminphase([1], [1, -0.5]); // => true
```

## See Also

[`ismaxphase`](ismaxphase.md) is the outside-the-circle mirror case.
