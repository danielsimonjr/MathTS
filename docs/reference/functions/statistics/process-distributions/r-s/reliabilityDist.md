# reliabilityDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/process-distributions/reliability-distribution.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/process-distributions/reliability-distribution.ts)

**Surfaces:** functions export

**Usage**

```ts
reliabilityDist(system: CoherentSystemSpec, components: readonly Distribution[]): Distribution
```

<!-- END GENERATED -->

Distribution of the time to failure of a system of independent components.

## Details

- The system is `'series'`, `'parallel'`, `{ kind: 'kOfN', k }`, `{ kind: 'minCutSets', n, cutSets }` or `{ kind: 'structure', n, evaluate }`.
- `evaluate` receives the component states (1 works) and returns 1 or 0; it takes the place of the Boolean expression of Wolfram. A general structure has at most 16 components.
- The components must be continuous distributions on non-negative numbers. The moments come from quadrature of the survival function.

## Examples

### Basic Examples

```ts
const parts = [exponentialDist(1), exponentialDist(2)];
reliabilityDist('series', parts).mean; // => 0.3333333333333333
reliabilityDist('parallel', parts).mean; // => 1.1666666666666665
const parts3 = [exponentialDist(1), exponentialDist(2), exponentialDist(3)];
reliabilityDist({ kind: 'kOfN', k: 2 }, parts3).mean; // => 0.45
```

## See Also

[`stationaryDist`](stationaryDist.md) gives the long run of a process; [`hazardFunction`](../../distribution-api/b-i/hazardFunction.md) rates the fitted lifetime.
