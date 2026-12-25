# randi

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/random-generators/matlab-rng.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/random-generators/matlab-rng.ts)

**Surfaces:** functions export

**Usage**

```ts
randi(first: number | readonly [number, number] | RandStream | Generator, ...rest: unknown[]): number | NestedArray<number>
```

**See Also:** [`rand`](rand.md) · [`randn`](randn.md) · [`randperm`](randperm.md) · [`rng`](rng.md)
<!-- END GENERATED -->

Uniform random integers in `imin...imax` inclusive, in the MATLAB `randi` shapes.

## Details

- `randi(imax, ...dims)` draws in [1, imax], `randi([imin, imax], ...dims)` in the given range, and a leading `RandStream` or `Generator` selects the stream; `imax` is a positive safe integer.

## Examples

### Basic Examples

```ts
rng('default');
randi(10); // => 9
randi([3, 7]); // => 3
```

## See Also

[`rand`](rand.md) draws real numbers; [`randomInt`](../../random-variables/p-s/randomInt.md) draws on the mathjs stream.
