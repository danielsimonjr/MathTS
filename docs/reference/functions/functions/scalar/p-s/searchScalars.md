# searchScalars

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-search.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-search.ts)

**Surfaces:** functions export

**Usage**

```ts
searchScalars(problem: ScalarSearchProblem, options: ScalarSearchOptions): AsyncGenerator<SearchProgress, ScalarSearchResult>
```

**See Also:** [`runScalarSearch`](runScalarSearch.md)
<!-- END GENERATED -->

Evolutionary symbolic regression over scalar expression trees.

## Details

- An async generator: it yields one `SearchProgress` after the initial population and one after every generation, and the returned value is the final `ScalarSearchResult` (with `front`, `stopReason`, `evaluations`).
- The evolution draws mutations by weight (`DEFAULT_MUTATION_WEIGHTS`), refits constants with [`fitScalarParameters`](../a-f/fitScalarParameters.md) and ranks with the Pareto hall ([`paretoFront`](paretoFront.md)); evaluations never exceed `options.maxEvaluations`.
- `options.seed` or `options.rng` (never both) makes a run reproducible: two runs with the same inputs and seed agree bit for bit.
- Options include `loss` (default `'l2'`), `rowWeights`, `invalidRows` (`'reject'` or `'penalize'`), `simplify` (`'off'`, `'constants'`, `'algebraic'`), `dimensions`, `signal`, `earlyStop`, `parsimony`, `warmupMaxSize` and `expressionSpec` for templates and graphs.
- `grammar.admit` binds seeds and offspring when set; a rejected child is a failed attempt, a rejected seed is skipped.

## Examples

### Basic Examples

In a caller that awaits the generator (the doc-test does not await yet, so this page carries no `ts` example):

```ts
// for await (const progress of searchScalars(problem, options)) { ... }
// const result = await searchScalars(problem, options).return?.();
```

## See Also

[`runScalarSearch`](runScalarSearch.md) runs the same search to the end in one call, and [`searchTypedScalars`](searchTypedScalars.md) evolves with a custom element type.
