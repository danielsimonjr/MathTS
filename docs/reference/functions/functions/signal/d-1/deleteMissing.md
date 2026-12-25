# deleteMissing

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/mathematica-signal-helpers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/mathematica-signal-helpers.ts)

**Surfaces:** functions export

**Usage**

```ts
deleteMissing<T>(data: readonly (T | MissingValue | null | undefined)[], opts?: DeleteMissingOptions): T[]
```

**See Also:** [`binaryReadList`](../b-1/binaryReadList.md) · [`contourDetect`](../c-2/contourDetect.md) · [`crossingDetect`](../c-2/crossingDetect.md) · [`deleteAnomalies`](deleteAnomalies.md) · [`findAnomalies`](../f-1/findAnomalies.md) · [`findFaces`](../f-1/findFaces.md) · [`maxDetect`](../m-1/maxDetect.md) · [`minDetect`](../m-1/minDetect.md)
<!-- END GENERATED -->

Delete missing entries from a list.

## Details

- `deleteMissing(data)` returns the list with the missing entries (`Missing`, `null`, `undefined`, `NaN`) removed, as an iterable list object (Wolfram `DeleteMissing`).

## Examples

### Basic Examples

```ts
Array.from(deleteMissing([1, null, 3])).length; // => 2
```

## See Also

[`synthesizeMissingValues`](../s-3/synthesizeMissingValues.md) fills the gaps instead of deleting them.
