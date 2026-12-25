# scaleFilterSections

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/systems/system-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/systems/system-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
scaleFilterSections(sosInput: NativeMatrixInput<readonly (readonly number[])[]>, norm: 'inf' | 'Linf' | 'two' | 'L2' | 'one' | 'L1' = 'Linf'): ScaledSosResult
```

**See Also:** [`eqtflength`](../e/eqtflength.md) · [`filternorm`](../f-1/filternorm.md) · [`freqs`](../f-3/freqs.md) · [`freqz_sos`](../f-3/freqz_sos.md) · [`impz`](../i-3/impz.md) · [`impzlength`](../i-3/impzlength.md) · [`isallpass`](../i-3/isallpass.md) · [`isfir`](../i-3/isfir.md)
<!-- END GENERATED -->

Scale second-order sections to a norm.

## Details

- `scaleFilterSections(sos, pnorm?)` scales each section so the cumulative transfer functions carry the given unit norm: `'inf'`, `'two'` or `'one'` (MATLAB `scaleFilterSections`).
- The result is `{ sos, g }` with the overall gain correction.

## Examples

### Basic Examples

```ts
scaleFilterSections([[1, 1, 0, 1, -0.5, 0]], 'inf').sos.length; // => 1
```

## See Also

[`filternorm`](../f-1/filternorm.md) reports the norm of the unscaled filter.
