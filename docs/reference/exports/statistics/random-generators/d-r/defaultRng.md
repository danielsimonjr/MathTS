# defaultRng

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/random-generators/generator.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/random-generators/generator.ts)

**Surfaces:** functions export

**Usage**

```ts
defaultRng(seed?: DefaultRngInput): Generator
```

<!-- END GENERATED -->

Constructs the NumPy-compatible `Generator` with its default PCG64 bit generator.

## Details

- `defaultRng(seed)` follows `numpy.random.default_rng`: a passed `Generator` is returned as is, a `BitGenerator` is wrapped, and any other seed seeds a new `PCG64` through a `SeedSequence`.
- The result carries the full NumPy surface: `random`, `integers`, `normal`, `beta`, `choice`, `shuffle`, `permutation` and the other samplers, bit-exact with NumPy.

## Examples

### Basic Examples

```ts
const g = defaultRng(0);
Array.from(g.random(3)); // => [0.6369616873214543, 0.2697867137638703, 0.04097352393619469]
```

## See Also

[`randomGeneratorState`](randomGeneratorState.md) snapshots its state; [`rng`](rng.md) is the MATLAB stream; [`randomVariate`](randomVariate.md) accepts it through `options.rng`.
