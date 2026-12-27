# frdata

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/model-data/frequency-data.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/model-data/frequency-data.ts)

**Surfaces:** functions export

**Usage**

```ts
frdata(sys: FrequencyResponseDataModel): FrdData
```

**See Also:** [`evalfr`](evalfr.md) · [`frd`](frd.md)
<!-- END GENERATED -->

Extract the samples of a frequency-response model.

## Details

- Returns `{ response, freq, Ts }`, and the delays stay in the model metadata.
- A value that is not a frequency-response model throws `TypeError`.
- The frequencies come back in the order they were stored.
- [`frd`](frd.md) builds the model.

## Examples

### Basic Examples

```ts
frdata(frd([1, 0.5], [1, 10])).freq; // => [1,10]
```

## See Also

[`frd`](frd.md), [`evalfr`](evalfr.md), [`tfdata`](../t-z/tfdata.md).
