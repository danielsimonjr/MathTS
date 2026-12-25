# random

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/random-variables/random.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/random-variables/random.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
random(args_0: number): number
random(args_0: number, args_1: number): number
random(...args: unknown[]): unknown
```

**See Also:** [`pickRandom`](pickRandom.md) · [`randomInt`](randomInt.md) · [`seedProbabilityRng`](seedProbabilityRng.md)
<!-- END GENERATED -->

Uniform random numbers from the shared seeded generator.

## Details

- Signatures: `random()` draws in [0, 1), `random(max)` in [0, max), `random(min, max)` in [min, max); `max < min` throws.
- A size (an array of dimension lengths or a matrix) fills an array or matrix of that size: `random([2, 2], min, max)`.
- Bigint arguments give integer draws; `random` re-seeds through `seedProbabilityRng`.

## Examples

### Basic Examples

```ts
seedProbabilityRng(1);
random(); // => 0.2694488477791326
random(100); // => 43.440878183925165
random(30, 40); // => 38.74077930087387
random([2, 2]); // => [[0.24815964810523447, 0.5475022964720837], [0.5186533177082818, 0.7480239601540962]]
```

## See Also

[`randomInt`](randomInt.md) draws integers, [`pickRandom`](pickRandom.md) samples from arrays, and [`seedProbabilityRng`](seedProbabilityRng.md) re-seeds the process.
