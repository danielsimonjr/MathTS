# isallpass

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/systems/system-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/systems/system-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
isallpass(b: RealVec | VectorMatrix, a: RealVec | VectorMatrix = [1], tol = Math.pow(Number.EPSILON, 2 / 3)): boolean
```

**See Also:** [`eqtflength`](../e/eqtflength.md) · [`filternorm`](../f-1/filternorm.md) · [`freqs`](../f-3/freqs.md) · [`freqz_sos`](../f-3/freqz_sos.md) · [`impz`](impz.md) · [`impzlength`](impzlength.md) · [`isfir`](isfir.md) · [`islinphase`](islinphase.md)
<!-- END GENERATED -->

Whether a filter is allpass.

## Details

- `isallpass(b, a, tol?)` holds when the magnitude response of `b / a` is constant at every frequency, within the tolerance (MATLAB `isallpass`).

## Examples

### Basic Examples

```ts
isallpass([1, 0.5], [0.5, 1]); // => true
```

## See Also

[`isstable`](isstable.md) checks the poles, and [`designHalfbandIIR`](../d-1/designHalfbandIIR.md) builds two allpass branches.
