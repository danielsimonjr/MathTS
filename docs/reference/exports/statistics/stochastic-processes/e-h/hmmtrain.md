# hmmtrain

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/hmm.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/hmm.ts)

**Surfaces:** functions export

**Usage**

```ts
hmmtrain(seqs: readonly (number | string)[] | readonly (readonly (number | string)[])[], transGuess: readonly (readonly number[])[], emisGuess: readonly (readonly number[])[], opts?: HMMTrainOptions): HMMTrainResult
```

**See Also:** [`FindHiddenMarkovStates`](FindHiddenMarkovStates.md) · [`HiddenMarkovProcess`](HiddenMarkovProcess.md) · [`hmmdecode`](hmmdecode.md) · [`hmmestimate`](hmmestimate.md) · [`hmmgenerate`](hmmgenerate.md) · [`hmmviterbi`](hmmviterbi.md)
<!-- END GENERATED -->

Baum-Welch EM estimation of HMM matrices from unlabeled sequences.

## Details

- `hmmtrain(seqs, transGuess, emisGuess, opts?)` takes one sequence or a list of sequences and improves the guess matrices by Expectation-Maximization to a stationary point of the likelihood.
- The result is `{ trans, emis, init, logLikelihoods, converged, iterations }`: the trained matrices, the final initial distribution (when `opts.init` was supplied), the per-iteration log-likelihoods and the iteration count.
- `opts` carries `maxIterations` (default `500`), `tolerance` (default `1e-6`), `init`, `stateNames`/`symbols` and `seed`.

## Examples

### Basic Examples

```ts
const t = hmmtrain(
  [
    [0, 0, 1],
    [0, 1, 1],
  ],
  [
    [0.5, 0.5],
    [0.5, 0.5],
  ],
  [
    [0.5, 0.5],
    [0.5, 0.5],
  ]
);
t.iterations; // => 2
```

## See Also

[`hmmestimate`](hmmestimate.md) needs labeled states instead of a guess.
