# binaryReadList

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/mathematica-signal-helpers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/mathematica-signal-helpers.ts)

**Surfaces:** functions export

**Usage**

```ts
binaryReadList(bytes: Uint8Array | ArrayBuffer | readonly number[], type: 'Character8', opts?: BinaryReadOptions): string[]
binaryReadList(bytes: Uint8Array | ArrayBuffer | readonly number[], type?: Exclude<BinaryDataType, 'Character8'>, opts?: BinaryReadOptions): number[]
binaryReadList(bytes: Uint8Array | ArrayBuffer | readonly number[], type: BinaryDataType = 'Byte', opts?: BinaryReadOptions): number[] | string[]
```

**See Also:** [`contourDetect`](../c-2/contourDetect.md) · [`crossingDetect`](../c-2/crossingDetect.md) · [`deleteAnomalies`](../d-1/deleteAnomalies.md) · [`deleteMissing`](../d-1/deleteMissing.md) · [`findAnomalies`](../f-1/findAnomalies.md) · [`findFaces`](../f-1/findFaces.md) · [`maxDetect`](../m-1/maxDetect.md) · [`minDetect`](../m-1/minDetect.md)
<!-- END GENERATED -->

Decode binary bytes into numbers.

## Details

- `binaryReadList(bytes, type?, opts?)` decodes the byte source (`Uint8Array`, `ArrayBuffer` or a byte-valued array) into numbers, purely in memory (Wolfram `BinaryReadList`).
- The type is `'Byte'` by default, with the byte order of the options (`'little'` or `'big'`).

## Examples

### Basic Examples

```ts
binaryReadList(new Uint8Array([65, 66]), 'Byte').length; // => 2
```

## See Also

[`padding`](../p-1/padding.md) is the Wolfram helper of the same family.
