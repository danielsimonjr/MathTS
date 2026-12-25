# tfdata

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/model-data/accessors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/model-data/accessors.ts)

**Surfaces:** functions export

**Usage**

```ts
tfdata(sys: LtiModelInput, format: 'v'): TfVectorData
tfdata(sys: LtiModelInput): TfCellData
tfdata(sys: LtiModelInput, format?: 'v'): TfVectorData | TfCellData
```

**See Also:** [`db2mag`](../d/db2mag.md) · [`filt`](../e-h/filt.md) · [`gensig`](../e-h/gensig.md) · [`isStableSystem`](../i-k/isStableSystem.md) · [`isproper`](../i-k/isproper.md) · [`mag2db`](../l-m/mag2db.md) · [`ssdata`](../s-1/ssdata.md) · [`zpkdata`](zpkdata.md)
<!-- END GENERATED -->

Extract the numerator and denominator coefficients of a model.

## Details

- Returns `{ num, den, Ts }`; for a multi-input or multi-output model the polynomials are nested per channel.
- `format` `'v'` returns plain vectors for a single-input single-output model, padded to a common length.
- `Ts` is `0` for a continuous-time model.
- The coefficients are in descending powers, and a single-input single-output system is padded on the left with zeros.

## Examples

### Basic Examples

```ts
tfdata(tf([1], [1, 1]), 'v'); // => {"num":[0,1],"den":[1,1],"Ts":0}
```

## See Also

[`zpkdata`](zpkdata.md), [`ssdata`](../s-1/ssdata.md), [`tf`](tf.md).
