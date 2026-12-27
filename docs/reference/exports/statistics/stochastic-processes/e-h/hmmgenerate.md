# hmmgenerate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/hmm.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/hmm.ts)

**Surfaces:** functions export

**Usage**

```ts
hmmgenerate(length: number, trans: readonly (readonly number[])[], emis: readonly (readonly number[])[], opts?: HMMGenerateOptions): HMMGenerateResult<number | string, number | string>
```

**See Also:** [`FindHiddenMarkovStates`](FindHiddenMarkovStates.md) · [`HiddenMarkovProcess`](HiddenMarkovProcess.md) · [`hmmdecode`](hmmdecode.md) · [`hmmestimate`](hmmestimate.md) · [`hmmtrain`](hmmtrain.md) · [`hmmviterbi`](hmmviterbi.md)
<!-- END GENERATED -->

Generates a random state and emission sequence from an HMM (MATLAB parity).

## Details

- `hmmgenerate(length, trans, emis, opts?)` samples `length` steps: the first state from the initial distribution (default uniform; `opts.init` overrides), later states from `trans` rows, and each emission from the corresponding `emis` row.
- The result is the frozen `{ seq, states }`, each of length `length`.
- `opts` accepts `stateNames` and `symbols` (both must match the matrix shape), plus `seed` for reproducibility.

## Examples

### Basic Examples

```ts
const g = hmmgenerate(
  4,
  [
    [1, 0],
    [1, 0],
  ],
  [
    [1, 0],
    [0, 1],
  ],
  { seed: 1 }
);
g.seq; // => [0, 0, 0, 0]
```

## See Also

[`hmmdecode`](hmmdecode.md) reads a generated sequence back.
