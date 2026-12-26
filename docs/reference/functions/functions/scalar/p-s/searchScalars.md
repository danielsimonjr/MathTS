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
- The required `options.rng` makes a run reproducible. Two runs with the same inputs and seed agree bit for bit.
- Options include `loss` (default `'l2'`), `rowWeights`, `invalidRows` (`'reject'` or `'penalize'`), `simplify` (`'off'`, `'constants'`, `'algebraic'`), `dimensions`, `signal`, `earlyStop`, `parsimony`, `warmupMaxSize` and `expressionSpec` for templates and graphs.
- `grammar.admit` binds seeds and offspring when set; a rejected child is a failed attempt, a rejected seed is skipped.

## Examples

### Basic Examples

```ts
const x = Float64Array.of(1, 2, 3);
const search = searchScalars(
  { variables: ['x'], columns: [x], observed: x.map((v) => v * v) },
  {
    grammar: { variables: ['x'], binary: ['*'], unary: [], literals: [1], maxSize: 5 },
    rng: createSeededRng(1),
    maxEvaluations: 200,
  }
);
const first = await search.next();
first.done; // => false
while (!(await search.next()).done) {
  // Advance through the remaining generations.
}
```

## See Also

[`runScalarSearch`](runScalarSearch.md) runs the same search to the end in one call, and [`searchTypedScalars`](searchTypedScalars.md) evolves with a custom element type.
