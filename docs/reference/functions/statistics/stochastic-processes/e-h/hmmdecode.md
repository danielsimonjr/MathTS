# hmmdecode

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/hmm.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/hmm.ts)

**Surfaces:** functions export

**Usage**

```ts
hmmdecode(seq: readonly (number | string)[], trans: readonly (readonly number[])[], emis: readonly (readonly number[])[], opts?: HMMOptions): HMMDecodeResult
```

**See Also:** [`FindHiddenMarkovStates`](FindHiddenMarkovStates.md) · [`HiddenMarkovProcess`](HiddenMarkovProcess.md) · [`hmmestimate`](hmmestimate.md) · [`hmmgenerate`](hmmgenerate.md) · [`hmmtrain`](hmmtrain.md) · [`hmmviterbi`](hmmviterbi.md)
<!-- END GENERATED -->

Forward-backward posterior decoding of an observation sequence (MATLAB parity).

## Details

- `hmmdecode(seq, trans, emis, opts?)` computes for each time step the posterior state probabilities `pStates[i][t] = P(S_t = i | seq)` from the row-stochastic transition matrix `trans` and emission matrix `emis`.
- The result is the `HMMDecodeResult` `{ pStates, logPSeq, forward, backward, scaling }`; `logPSeq` is the log-probability of the sequence, and `scaling[t]` re-normalizes the recursion (`logPSeq = sum(log(scaling[t]))`).
- `opts` carries `symbols` (to name the emission columns) and `init` (the initial distribution, default uniform).

## Examples

### Basic Examples

```ts
const A = [
  [0.6, 0.4],
  [0.3, 0.7],
];
const B = [
  [0.9, 0.1],
  [0.2, 0.8],
];
hmmdecode([0, 0, 1], A, B).logPSeq; // => -1.8897339952526184
```

## See Also

[`hmmviterbi`](hmmviterbi.md) decodes the single best path instead.
