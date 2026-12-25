# randn

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/random-generators/matlab-rng.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/random-generators/matlab-rng.ts)

**Surfaces:** functions export

**Usage**

```ts
randn(...args: unknown[]): number | NestedArray<number>
```

**See Also:** [`rand`](rand.md) · [`randi`](randi.md) · [`randperm`](randperm.md) · [`rng`](rng.md)
<!-- END GENERATED -->

Standard normal draws in the MATLAB `randn` shapes.

## Details

- `randn()` is a scalar, `randn(n)` an n x n array, `randn(m, n, ...)` or `randn([m, n, ...])` a column-major array; a leading stream or a trailing `'single'` work as in `rand`.

## Examples

### Basic Examples

```ts
rng('default');
randn(); // => 1.4985455959640672
randn(2, 3).length; // => 2
```

## See Also

{rand@random-generators} is the uniform form; {randomVariate@random-generators} draws from a full distribution.
