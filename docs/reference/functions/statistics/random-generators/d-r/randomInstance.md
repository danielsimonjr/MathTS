# randomInstance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/random-generators/wolfram-random.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/random-generators/wolfram-random.ts)

**Surfaces:** functions export

**Usage**

```ts
randomInstance(spec: RandomInstanceSpec, options?: RandomInstanceOptions): RandomInstanceResult
```

**See Also:** [`randomComplex`](randomComplex.md) · [`randomGeneratorState`](randomGeneratorState.md) · [`randomPermutation`](randomPermutation.md) · [`randomSeeding`](randomSeeding.md) · [`randomVariate`](randomVariate.md) · [`randomWord`](randomWord.md)
<!-- END GENERATED -->

A realization of variables that satisfies given constraints (Wolfram `RandomInstance`).

## Details

- `spec.variables` maps a name to a `[min, max]` interval or a distribution object; every value is drawn independently until all `spec.constraints` hold, up to `options.maxAttempts` (default 10,000).
- The result is `{ values, attempts }`; a `seed` or `rng` option fixes the search.

## Examples

### Basic Examples

```ts
const r = randomInstance(
  {
    variables: { x: [0, 10], y: [0, 10] },
    constraints: [(v) => v.x * v.x + v.y * v.y <= 100 && v.x + v.y >= 12],
  },
  { seed: 1 }
);
r.values.x * r.values.x + r.values.y * r.values.y <= 100; // => true
r.attempts <= 10000; // => true
```

## See Also

[`randomVariate`](randomVariate.md) draws without constraints; [`randomComplex`](randomComplex.md) draws points of the plane.
