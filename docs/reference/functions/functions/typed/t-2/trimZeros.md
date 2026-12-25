# trimZeros

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-manipulation/padding.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-manipulation/padding.ts)

**Surfaces:** functions export

**Usage**

```ts
trimZeros(filt: ArrayManipulationInput, trim: TrimZerosMode = 'fb', axis?: number | readonly number[] | NumericTypedArray | null): ArrayManipulationOutput
```

**See Also:** [`pad`](../p-1/pad.md) · [`paddata`](../p-1/paddata.md) · [`resizeArray`](../r-1/resizeArray.md) · [`trimdata`](trimdata.md)
<!-- END GENERATED -->

Trim leading and/or trailing all-zero entries along one or more axes (`numpy.trim_zeros`).

## Details

- `a` — Array to trim.
- Zeros are exact `0`, `-0`, `false`, or `0n`; `NaN` and other values are never treated as zero.
- `options` — `{ trim: 'fb' | 'f' | 'b', axis }` pick the sides and axis.

## Examples

### Basic Examples

```ts
trimZeros([0, 1, 2, 0]); // => [1, 2]
```

## See Also

[[`trimdata`](trimdata.md)](trimdata.md) trims to a length instead.
