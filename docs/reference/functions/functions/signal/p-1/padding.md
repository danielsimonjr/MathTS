# padding

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/mathematica-signal-helpers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/mathematica-signal-helpers.ts)

**Surfaces:** functions export

**Usage**

```ts
padding(data: RealSeq, padWidth: number | readonly [number, number], mode?: PaddingMode): number[]
padding(data: readonly (readonly number[])[], padWidth: | number | readonly [number, number] | readonly [readonly [number, number], readonly [number, number]], mode?: PaddingMode): number[][]
padding(data: RealSeq | readonly (readonly number[])[], padWidth: | number | readonly [number, number] | readonly [readonly [number, number], readonly [number, number]], mode: PaddingMode = 0): number[] | number[][]
```

**See Also:** [`binaryReadList`](../b-1/binaryReadList.md) · [`contourDetect`](../c-2/contourDetect.md) · [`crossingDetect`](../c-2/crossingDetect.md) · [`deleteAnomalies`](../d-1/deleteAnomalies.md) · [`deleteMissing`](../d-1/deleteMissing.md) · [`findAnomalies`](../f-1/findAnomalies.md) · [`findFaces`](../f-1/findFaces.md) · [`maxDetect`](../m-1/maxDetect.md)
<!-- END GENERATED -->

Pad an array by a padding rule.

## Details

- `padding(data, padLength, rule?, opts?)` extends a vector or matrix with the rule `'fixed'` (a constant), `'periodic'`, `'reflected'`, `'reversed'`, `'reversedNegated'` or `'extrapolated'` (Wolfram `Padding`).

## Examples

### Basic Examples

```ts
padding([1, 2, 3], 1, 'reflected'); // => [2, 1, 2, 3, 2]
```

## See Also

[`missing`](../m-1/missing.md) is the sentinel of the same Wolfram family.
