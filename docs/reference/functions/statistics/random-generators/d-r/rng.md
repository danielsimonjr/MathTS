# rng

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/random-generators/matlab-rng.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/random-generators/matlab-rng.ts)

**Surfaces:** functions export

**Usage**

```ts
rng(seedOrCommand?: number | 'default' | 'shuffle' | RngSettings, generatorType?: RandStreamType): RngSettings
```

**See Also:** [`rand`](rand.md) · [`randi`](randi.md) · [`randn`](randn.md) · [`randperm`](randperm.md)
<!-- END GENERATED -->

Controls the global MATLAB random stream used by `rand`, `randn`, `randi` and `randperm`.

## Details

- `rng()` reads the current `{ type, seed, state }` settings without changing them; `rng('default')` resets to Mersenne Twister seed 0, `rng('shuffle')` reseeds with OS entropy, `rng(seed, type?)` reseeds and optionally switches the generator type, and `rng(saved)` restores an earlier settings object.
- It returns the previous settings on every change, and it does not touch the mathjs stream (`seedProbabilityRng` seeds that one separately).

## Examples

### Basic Examples

```ts
const prev = rng('default');
rand(); // => 0.8147236863931789
rng(prev);
```

### Applications

Save the stream partway through a simulation and replay the next draw. Restore the caller’s stream afterward.

```ts
const original = rng(42);
rand();
const checkpoint = rng();
const next = rand();
rng(checkpoint);
rand() === next; // => true
rng(original);
```

## See Also

[`rand`](rand.md) draws on the stream; [`randperm`](randperm.md) permutes; [`defaultRng`](defaultRng.md) is the NumPy surface with its own stream.
