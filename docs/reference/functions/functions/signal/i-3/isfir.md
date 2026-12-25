# isfir

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/systems/system-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/systems/system-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
isfir(b: RealVec | VectorMatrix, a: RealVec | VectorMatrix = [1]): boolean
```

**See Also:** [`eqtflength`](../e/eqtflength.md) · [`filternorm`](../f-1/filternorm.md) · [`freqs`](../f-3/freqs.md) · [`freqz_sos`](../f-3/freqz_sos.md) · [`impz`](impz.md) · [`impzlength`](impzlength.md) · [`isallpass`](isallpass.md) · [`islinphase`](islinphase.md)
<!-- END GENERATED -->

Whether a filter is FIR.

## Details

- `isfir(b, a)` holds when every pole sits at the origin, matching MATLAB `isfir`.

## Examples

### Basic Examples

```ts
isfir([1, 2], [1]); // => true
```

## See Also

[`isstable`](isstable.md) checks the general pole stability.
