# qrandstream

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-simulation/quasi-random-stream.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-simulation/quasi-random-stream.ts)

**Surfaces:** functions export

**Usage**

```ts
qrandstream(source: 'sobol' | 'halton' | QuasiRandomPointSet, d?: number, options?: { skip?: number; leap?: number; }): QuasiRandomStream
```

**See Also:** [`sobolset`](sobolset.md)
<!-- END GENERATED -->

Stream of quasi-random points that continues across reads (MATLAB `qrandstream`).

## Details

- `qrandstream(source, d?, options?)` takes 'sobol', 'halton' or a point set; `qrand(n)` returns the next `n` points and the stream keeps its position.

## Examples

### Basic Examples

```ts
const q = qrandstream('halton', 2);
q.qrand(2); // => [[0, 0], [0.5, 0.3333333333333333]]
q.qrand(1); // => [[0.25, 0.6666666666666666]]
```

## See Also

[`haltonset`](../../matlab-procedures/a-t/haltonset.md) and [`sobolset`](sobolset.md) are the point sets.
