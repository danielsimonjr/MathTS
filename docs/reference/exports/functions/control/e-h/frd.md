# frd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/model-data/frequency-data.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/model-data/frequency-data.ts)

**Surfaces:** functions export

**Usage**

```ts
frd(responseOrSys: FrequencyResponseInput | EvaluableSystem, freq: ControlVectorInput, options: FrdOptions = {}): FrequencyResponseDataModel
```

**See Also:** [`evalfr`](evalfr.md) · [`frdata`](frdata.md)
<!-- END GENERATED -->

Create a frequency-response data model.

## Details

- `frd(response, freq, options)` stores measured samples, given as `h[k]` or `response[k][output][input]`.
- `frd(sys, w)` samples any LTI, delay or descriptor model, multi-channel and discrete-time models included, and folds the model delays into the response.
- Frequencies are in rad/s unless `options.frequencyUnit` says otherwise.
- `options` also sets the sample time, the channel names and the delays.

## Examples

### Basic Examples

```ts
frd(tf([1], [1, 1]), [0, 1]).response[1][0][0]; // => {"re":0.5,"im":-0.5}
```

## See Also

[`frdata`](frdata.md), [`evalfr`](evalfr.md), [`freqresp`](freqresp.md).
