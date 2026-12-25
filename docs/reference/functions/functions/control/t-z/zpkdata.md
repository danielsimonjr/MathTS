# zpkdata

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/model-data/accessors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/model-data/accessors.ts)

**Surfaces:** functions export

**Usage**

```ts
zpkdata(sys: LtiModelInput, format: 'v'): ZpkVectorData
zpkdata(sys: LtiModelInput): ZpkCellData
zpkdata(sys: LtiModelInput, format?: 'v'): ZpkVectorData | ZpkCellData
```

**See Also:** [`db2mag`](../d/db2mag.md) · [`filt`](../e-h/filt.md) · [`gensig`](../e-h/gensig.md) · [`isStableSystem`](../i-k/isStableSystem.md) · [`isproper`](../i-k/isproper.md) · [`mag2db`](../l-m/mag2db.md) · [`ssdata`](../s-1/ssdata.md) · [`tfdata`](tfdata.md)
<!-- END GENERATED -->

Extract the zeros, poles and gains of a model.

## Details

- Returns `{ z, p, k, Ts }`; for a multi-input or multi-output model the roots are nested per channel.
- A root is a complex record with `re` and `im`.
- `format` `'v'` returns plain vectors for a single-input single-output model.
- `Ts` is `0` for a continuous-time model.

## Examples

### Basic Examples

```ts
const d = zpkdata(tf([2, 2], [1, 5, 6]), 'v');
d.k; // => 2
d.z; // => [{"re":-1,"im":0}]
```

## See Also

[`tfdata`](tfdata.md), [`ssdata`](../s-1/ssdata.md), [`zpk`](zpk.md).
