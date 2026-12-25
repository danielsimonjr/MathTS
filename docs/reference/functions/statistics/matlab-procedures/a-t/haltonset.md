# haltonset

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-procedures/halton-set.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-procedures/halton-set.ts)

**Surfaces:** functions export

**Usage**

```ts
haltonset(d: number, options?: HaltonSetOptions): HaltonSet
```

<!-- END GENERATED -->

Halton quasi-random point set: coordinate j of point i is the radical inverse of i in the j-th prime base.

## Details

- `haltonset(d, options?)` returns a point set whose `net(n)` reads the first `n` points and `point(i)` any point directly (the set is a function of the index); the first point is the origin.
- `skip` drops the first points of the sequence and `leap` advances by more than one between points, so parallel streams can split the sequence.

## Examples

### Basic Examples

```ts
haltonset(2).net(3); // => [[0, 0], [0.5, 0.3333333333333333], [0.25, 0.6666666666666666]]
haltonset(2, { skip: 1 }).net(2); // => [[0.5, 0.3333333333333333], [0.25, 0.6666666666666666]]
```

## See Also

[`sobolset`](../../matlab-simulation/m-s/sobolset.md) is the other low-discrepancy set; [`qrandstream`](../../matlab-simulation/m-s/qrandstream.md) streams it; [`rand`](../../random-generators/d-r/rand.md) draws pseudo-randomly instead.
