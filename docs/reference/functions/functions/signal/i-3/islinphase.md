# islinphase

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/systems/system-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/systems/system-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
islinphase(b: RealVec | VectorMatrix, a: RealVec | VectorMatrix = [1], tol = Math.pow(Number.EPSILON, 2 / 3)): boolean
```

**See Also:** [`eqtflength`](../e/eqtflength.md) · [`filternorm`](../f-1/filternorm.md) · [`freqs`](../f-3/freqs.md) · [`freqz_sos`](../f-3/freqz_sos.md) · [`impz`](impz.md) · [`impzlength`](impzlength.md) · [`isallpass`](isallpass.md) · [`isfir`](isfir.md)
<!-- END GENERATED -->

Whether a filter has linear phase.

## Details

- `islinphase(b, a, tol?)` holds when the phase is a linear function of frequency, within the tolerance (MATLAB `islinphase`).

## Examples

### Basic Examples

```ts
islinphase([1, 2, 1], [1, 0.5, 0.25]); // => false
```

## See Also

[`isminphase`](isminphase.md) and [`ismaxphase`](ismaxphase.md) split IIR filters by where their zeros sit.
