# trimdata

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-manipulation/padding.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-manipulation/padding.ts)

**Surfaces:** functions export

**Usage**

```ts
trimdata(a: ArrayManipulationInput, m: number | readonly number[] | NumericTypedArray, options?: TrimdataOptions): ArrayManipulationOutput
```

**See Also:** [`pad`](../p-1/pad.md) · [`paddata`](../p-1/paddata.md) · [`resizeArray`](../r-1/resizeArray.md) · [`trimZeros`](trimZeros.md)
<!-- END GENERATED -->

Trim an array down to a target length (MATLAB [`trimdata`](trimdata.md)).

## Details

- `A` — Array to trim.
- `m` — Target length; axes already at or under `m` stay unchanged.

## Examples

### Basic Examples

```ts
trimdata([1, 2, 3], 2); // => [1, 2]
```

## See Also

[[`paddata`](../p-1/paddata.md)](../p-1/paddata.md) grows.
