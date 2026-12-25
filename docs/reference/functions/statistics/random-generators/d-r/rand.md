# rand

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/random-generators/matlab-rng.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/random-generators/matlab-rng.ts)

**Surfaces:** functions export

**Usage**

```ts
rand(...args: unknown[]): number | NestedArray<number>
```

**See Also:** [`randi`](randi.md) · [`randn`](randn.md) · [`randperm`](randperm.md) · [`rng`](rng.md)
<!-- END GENERATED -->

Uniform draws in (0, 1) in the MATLAB `rand` shapes.

## Details

- `rand()` is a scalar, `rand(n)` an n x n array, and `rand(m, n, ...)` or `rand([m, n, ...])` a column-major filled array of that shape.
- A leading `RandStream` or `Generator` replaces the global stream, and a final `'single'` rounds each draw to single precision.

## Examples

### Basic Examples

```ts
rng('default');
rand(); // => 0.8147236863931789
rand(2); // => [[0.9057919370756192, 0.9133758561390194], [0.12698681629350606, 0.6323592462254095]]
```

## See Also

{randn@random-generators} draws normals; {randi@random-generators} draw integers; {rng@random-generators} seeds the stream.
