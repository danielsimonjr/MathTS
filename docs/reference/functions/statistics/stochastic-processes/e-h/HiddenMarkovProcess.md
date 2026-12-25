# HiddenMarkovProcess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/hmm.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/hmm.ts)

**Surfaces:** functions export

**Usage**

```ts
HiddenMarkovProcess(init: number | readonly number[], transitionMatrix: readonly (readonly number[])[], emissions: readonly (readonly number[])[] | readonly DistLike[], opts?: { readonly symbols?: readonly (number | string)[]; }): HiddenMarkovProcessSpec
```

**See Also:** [`FindHiddenMarkovStates`](FindHiddenMarkovStates.md) · [`hmmdecode`](hmmdecode.md) · [`hmmestimate`](hmmestimate.md) · [`hmmgenerate`](hmmgenerate.md) · [`hmmtrain`](hmmtrain.md) · [`hmmviterbi`](hmmviterbi.md)
<!-- END GENERATED -->

Spec object of a hidden Markov process.

## Details

- `HiddenMarkovProcess(init, transitionMatrix, emissions, opts?)` builds the frozen spec: `init` is the initial state index (a non-negative integer) or the initial distribution vector, `transitionMatrix` a row-stochastic `n x n` matrix, and `emissions` either an `n x m` row-stochastic emission matrix (discrete symbols) or one distribution per state (each with `mean`, `variance` and `pdf`).
- `opts.symbols` names the emission symbols (its length must equal the emission columns) and is carried on the spec.
- The spec exposes `numStates`, `numSymbols`, `initialDistribution`, `transitionMatrix` and `emissionMatrix` or `emissionDistributions`; its `mean`, `variance` and `covariance` functions return `NaN` (the state sequence is hidden).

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
  ]
);
h.numStates; // => 2
HiddenMarkovProcess(
  0,
  [
    [1, 0],
    [0, 1],
  ],
  [
    [1, 0],
    [0, 1],
  ],
  { symbols: ['R', 'S'] }
).symbols; // => ['R', 'S']
```

## See Also

[`FindHiddenMarkovStates`](FindHiddenMarkovStates.md) decodes observations, and [`WeakStationarity`](../t-w/WeakStationarity.md) tests the emission moments.
