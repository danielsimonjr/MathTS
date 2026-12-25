# sobolset

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-simulation/quasi-random-stream.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-simulation/quasi-random-stream.ts)

**Surfaces:** functions export

**Usage**

```ts
sobolset(d: number, options?: SobolSetOptions): SobolSet
```

**See Also:** [`qrandstream`](qrandstream.md)
<!-- END GENERATED -->

Sobol quasi-random point set with the Joe and Kuo direction numbers.

## Details

- `sobolset(d, options?)` builds a set whose `net(n)` reads the first `n` points and `point(i)` any point of the sequence (indices below 2^32); `skip`, `leap` and `pointOrder` reshape it.

## Examples

### Basic Examples

```ts
sobolset(2).net(4); // => [[0, 0], [0.5, 0.5], [0.25, 0.75], [0.75, 0.25]]
```

## See Also

[`qrandstream`](qrandstream.md) streams it; [`haltonset`](../../matlab-procedures/a-t/haltonset.md) is the other base family.
