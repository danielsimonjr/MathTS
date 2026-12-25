# seedProbabilityRng

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/random-variables/random.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/random-variables/random.ts)

**Surfaces:** functions export

**Usage**

```ts
seedProbabilityRng(seed: string | number | null): void
```

**See Also:** [`pickRandom`](pickRandom.md) · [`random`](random.md) · [`randomInt`](randomInt.md)
<!-- END GENERATED -->

Re-seeds the process-wide number generator used by `random`, `randomInt` and `pickRandom`.

## Details

- Pass a string or number for a reproducible sequence; pass `null` to re-initialize with a time-based seed.
- `config({ randomSeed })` is the config-level equivalent; the generator is shared, so one re-seed changes every later draw in the process.

## Examples

### Basic Examples

```ts
seedProbabilityRng(1);
[random(), random()]; // => [0.2694488477791326, 0.43440878183925163]
seedProbabilityRng(1);
[random(), random()]; // => [0.2694488477791326, 0.43440878183925163]
```

## See Also

{random@random-variables} draws with the seeded generator; {randomInt@random-variables} draws integers; {pickRandom@random-variables} samples array elements.
