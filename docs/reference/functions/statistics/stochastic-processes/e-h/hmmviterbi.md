# hmmviterbi

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/hmm.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/hmm.ts)

**Surfaces:** functions export

**Usage**

```ts
hmmviterbi(seq: readonly (number | string)[], trans: readonly (readonly number[])[], emis: readonly (readonly number[])[], opts?: HMMOptions): (number | string)[]
```

**See Also:** [`FindHiddenMarkovStates`](FindHiddenMarkovStates.md) · [`HiddenMarkovProcess`](HiddenMarkovProcess.md) · [`hmmdecode`](hmmdecode.md) · [`hmmestimate`](hmmestimate.md) · [`hmmgenerate`](hmmgenerate.md) · [`hmmtrain`](hmmtrain.md)
<!-- END GENERATED -->

Most probable hidden state path of an observation sequence (log-space Viterbi).

## Details

- `hmmviterbi(seq, trans, emis, opts?)` computes the best single hidden state sequence for `seq` under the row-stochastic matrices `trans` and `emis`.
- The result is an array of state indices (numbers), or of the state names supplied as `opts.stateNames` (its length must equal the number of states).
- `opts` also accepts `symbols` for the emission columns and `init` for the initial distribution (default uniform).

## Examples

### Basic Examples

```ts
const A = [
  [0.5, 0.5],
  [0.2, 0.8],
];
const B = [
  [0.9, 0.1],
  [0.2, 0.8],
];
hmmviterbi([0, 1, 1], A, B); // => [0, 1, 1]
```

## See Also

[`hmmdecode`](hmmdecode.md) returns the full posterior instead, and [`FindHiddenMarkovStates`](FindHiddenMarkovStates.md) works on a [`HiddenMarkovProcess`](HiddenMarkovProcess.md) spec.
