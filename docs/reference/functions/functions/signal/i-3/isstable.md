# isstable

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/systems/system-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/systems/system-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
isstable(b: RealVec | VectorMatrix, a: RealVec | VectorMatrix = [1]): boolean
```

**See Also:** [`eqtflength`](../e/eqtflength.md) · [`filternorm`](../f-1/filternorm.md) · [`freqs`](../f-3/freqs.md) · [`freqz_sos`](../f-3/freqz_sos.md) · [`impz`](impz.md) · [`impzlength`](impzlength.md) · [`isallpass`](isallpass.md) · [`isfir`](isfir.md)
<!-- END GENERATED -->

Whether a filter is stable.

## Details

- `isstable(b, a)` is BIBO stability: every pole strictly inside the unit circle (MATLAB `isstable`).

## Examples

### Basic Examples

```ts
isstable([1], [1, -0.5]); // => true
```

## See Also

[`polystab`](../p-2/polystab.md) moves the roots inside for you.
