# synthesizeMissingValues

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/signal/windows-waveforms/mathematica-signal-helpers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/signal/windows-waveforms/mathematica-signal-helpers.ts)

**Surfaces:** functions export

**Usage**

```ts
synthesizeMissingValues(data: readonly (number | MissingValue | null | undefined)[], opts?: SynthesizeMissingOptions): number[]
```

**See Also:** [`binaryReadList`](../b-1/binaryReadList.md) · [`contourDetect`](../c-2/contourDetect.md) · [`crossingDetect`](../c-2/crossingDetect.md) · [`deleteAnomalies`](../d-1/deleteAnomalies.md) · [`deleteMissing`](../d-1/deleteMissing.md) · [`findAnomalies`](../f-1/findAnomalies.md) · [`findFaces`](../f-1/findFaces.md) · [`maxDetect`](../m-1/maxDetect.md)
<!-- END GENERATED -->

Impute missing entries.

## Details

- `synthesizeMissingValues(data)` replaces the missing entries (`Missing`, `null`, `undefined`, `NaN`) of a 1-D numeric sequence using linear interpolation between known neighbors by default. Before the first observation and after the last, linear interpolation extends the nearest observed value.
- Other `method` choices are `'nearest'`, `'mean'`, `'median'` and `'spline'`.

## Examples

### Basic Examples

```ts
synthesizeMissingValues([null, 1, null, 3, null]); // => [1, 1, 2, 3, 3]
```

## See Also

[`fillgaps`](../f-1/fillgaps.md) models the gaps with autoregression instead.
