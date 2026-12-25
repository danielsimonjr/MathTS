# hmmestimate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/hmm.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/hmm.ts)

**Surfaces:** functions export

**Usage**

```ts
hmmestimate(seq: readonly (number | string)[], states: readonly (number | string)[], opts?: HMMEstimateOptions): HMMEstimateResult
```

**See Also:** [`FindHiddenMarkovStates`](FindHiddenMarkovStates.md) · [`HiddenMarkovProcess`](HiddenMarkovProcess.md) · [`hmmdecode`](hmmdecode.md) · [`hmmgenerate`](hmmgenerate.md) · [`hmmtrain`](hmmtrain.md) · [`hmmviterbi`](hmmviterbi.md)
<!-- END GENERATED -->

Maximum-likelihood transition and emission matrices from a labeled sequence.

## Details

- `hmmestimate(seq, states, opts?)` counts the observed transitions and emissions of the state sequence `states` over the observation sequence `seq` of equal length, then normalizes the counts row-wise.
- The result is `{ trans, emis }` of frozen matrices; a row whose counts are all zero stays all zero.
- `opts` carries `stateNames`/`symbols` (to label states and emissions), `pseudoTransitions` and `pseudoEmissions` (additive prior counts of the same shapes).

## Examples

### Basic Examples

```ts
const e = hmmestimate([0, 0, 1, 1, 1], [0, 0, 0, 1, 1]);
e.trans; // => [[0.6666666666666666, 0.3333333333333333], [0, 1]]
e.emis; // => [[0.6666666666666666, 0.3333333333333333], [0, 1]]
```

## See Also

[`hmmtrain`](hmmtrain.md) runs EM when the hidden states are unknown.
