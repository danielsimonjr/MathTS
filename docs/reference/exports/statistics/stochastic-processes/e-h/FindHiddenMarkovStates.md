# FindHiddenMarkovStates

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/hmm.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/hmm.ts)

**Surfaces:** functions export

**Usage**

```ts
FindHiddenMarkovStates(observations: readonly (number | string)[], hmm: HiddenMarkovProcessSpec, method?: 'Viterbi' | 'PosteriorDecoding' | 'Posterior'): number[]
```

**See Also:** [`HiddenMarkovProcess`](HiddenMarkovProcess.md) · [`hmmdecode`](hmmdecode.md) · [`hmmestimate`](hmmestimate.md) · [`hmmgenerate`](hmmgenerate.md) · [`hmmtrain`](hmmtrain.md) · [`hmmviterbi`](hmmviterbi.md)
<!-- END GENERATED -->

Most probable hidden state sequence for observations under a hidden Markov process.

## Details

- `FindHiddenMarkovStates(observations, hmm, method?)` takes a `HiddenMarkovProcess` spec (built with [`HiddenMarkovProcess`](HiddenMarkovProcess.md)) and a non-empty observation list.
- `method` is `'Viterbi'` (default; the global MAP path), `'PosteriorDecoding'` or `'Posterior'` (the pointwise marginal `argmax_i P(S_t = i | observations)`).
- With a discrete emission matrix the observations are resolved against the symbols (`number` indices or the spec's symbols); with emission distributions each observation must be a finite number and each distribution provide `pdf(x)`.
- The result is the state index sequence (one integer per observation).

## Examples

### Basic Examples

```ts
const h = HiddenMarkovProcess(
  0,
  [
    [0.6, 0.4],
    [0.3, 0.7],
  ],
  [
    [0.9, 0.1],
    [0.2, 0.8],
  ],
  { symbols: ['R', 'S'] }
);
FindHiddenMarkovStates(['R', 'R', 'S', 'R'], h); // => [0, 0, 1, 0]
```

## See Also

[`hmmviterbi`](../e-h/hmmviterbi.md) is the MATLAB-flavored version with state names.
