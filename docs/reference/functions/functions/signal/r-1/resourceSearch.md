# resourceSearch

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/mathematica-signal-helpers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/mathematica-signal-helpers.ts)

**Surfaces:** functions export

**Usage**

```ts
resourceSearch(query: string, opts?: ResourceSearchOptions): ResourceSearchResult[]
```

**See Also:** [`binaryReadList`](../b-1/binaryReadList.md) · [`contourDetect`](../c-2/contourDetect.md) · [`crossingDetect`](../c-2/crossingDetect.md) · [`deleteAnomalies`](../d-1/deleteAnomalies.md) · [`deleteMissing`](../d-1/deleteMissing.md) · [`findAnomalies`](../f-1/findAnomalies.md) · [`findFaces`](../f-1/findFaces.md) · [`maxDetect`](../m-1/maxDetect.md)
<!-- END GENERATED -->

Search the signal-resource catalog.

## Details

- `resourceSearch(query, opts?)` searches a local, offline catalog by keyword and returns the matching entries, matching the `ResourceSearch` interface of the Wolfram Language without network access.

## Examples

### Basic Examples

```ts
resourceSearch('welch').length; // => 0
```

## See Also

[`missing`](../m-1/missing.md) is the other resource-side helper.
