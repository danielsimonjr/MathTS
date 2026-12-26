# dFixedPoints

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode-1634/dynamical-systems.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode-1634/dynamical-systems.ts)

**Surfaces:** functions export

**Usage**

```ts
dFixedPoints(f: ((x: number) => number) | ((x: number[]) => number[]), domainOrGuesses: readonly [number, number] | readonly number[] | readonly (readonly number[])[], options: DFixedPointsOptions = {}): number[] | number[][]
```

**See Also:** [`dStabilityConditions`](dStabilityConditions.md) · [`finiteTimeLyapunovExponent`](../f-1/finiteTimeLyapunovExponent.md) · [`fixedPointList`](../f-1/fixedPointList.md) · [`juliaSetBoettcher`](../j-k/juliaSetBoettcher.md) · [`juliaSetIterationCount`](../j-k/juliaSetIterationCount.md) · [`juliaSetPoints`](../j-k/juliaSetPoints.md) · [`mandelbrotSetBoettcher`](../m/mandelbrotSetBoettcher.md) · [`mandelbrotSetDistance`](../m/mandelbrotSetDistance.md)
<!-- END GENERATED -->

Fixed points of a discrete map `x = f(x)` (Mathematica `DFixedPoints`).

## Details

- `dFixedPoints(f, domain)` scans the bracket `[a, b]` for the fixed points of a 1-D map, refines every sign change and near-zero minimum with Brent or Newton steps, and returns the sorted, deduplicated points.
- For a d-D map, the second argument is one initial guess `number[]` or a list of guesses, refined by damped Newton; d-D results come back as `number[][]`.
- `options.samples` sets the 1-D grid count, and every returned point satisfies `x = f(x)` to the configured tolerance.

## Examples

### Basic Examples

The logistic-adjacent map `f(x) = 1 - x^2` has the golden-ratio fixed point in `[0, 1]`:

```ts
dFixedPoints((x) => 1 - x * x, [0, 1]); // => [0.6180339887498948]
```

### Properties and Relations

The result feeds the stability analysis directly:

```ts
dStabilityConditions((x) => 1 - x * x, dFixedPoints((x) => 1 - x * x, [0, 1])[0]).classification; // => 'unstable'
```

## See Also

[`dStabilityConditions`](dStabilityConditions.md) classifies the points this finds, and [`bisect`](../b-1/bisect.md) is the underlying bracketing idea.
