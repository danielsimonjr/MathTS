# missing

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/mathematica-signal-helpers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/mathematica-signal-helpers.ts)

**Surfaces:** functions export

**Usage**

```ts
missing(reason: string = 'NotAvailable', tag?: unknown): MissingValue
```

**See Also:** [`binaryReadList`](../b-1/binaryReadList.md) · [`contourDetect`](../c-2/contourDetect.md) · [`crossingDetect`](../c-2/crossingDetect.md) · [`deleteAnomalies`](../d-1/deleteAnomalies.md) · [`deleteMissing`](../d-1/deleteMissing.md) · [`findAnomalies`](../f-1/findAnomalies.md) · [`findFaces`](../f-1/findFaces.md) · [`maxDetect`](maxDetect.md)
<!-- END GENERATED -->

Typed missing-value sentinel.

## Details

- `missing(reason?, tag?)` builds a `MissingValue` object `{ _type: 'Missing', reason, tag }` (default `'NotAvailable'`), matching Wolfram `Missing`.

## Examples

### Basic Examples

```ts
missing().reason; // => 'NotAvailable'
```

## See Also

[`synthesizeMissingValues`](../s-3/synthesizeMissingValues.md) replaces these sentinels with estimates.
