# pdtri

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/noncentral-discrete-inverses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/noncentral-discrete-inverses.ts)

**Surfaces:** functions export

**Usage**

```ts
pdtri(k: number, y: number): number
```

**See Also:** [`nbdtrc`](nbdtrc.md) · [`nbdtri`](nbdtri.md) · [`nbdtrik`](nbdtrik.md) · [`nbdtrin`](nbdtrin.md) · [`ncfdtri`](ncfdtri.md) · [`ncfdtridfd`](ncfdtridfd.md) · [`ncfdtridfn`](ncfdtridfn.md) · [`ncfdtrinc`](ncfdtrinc.md)
<!-- END GENERATED -->

Finds the Poisson mean `m` for which the cumulative probability through count `k` equals `y`.

## Details

- The first argument is a nonnegative count threshold rounded down to an integer. At threshold zero the recovered mean is `-log(y)`, since the probability of zero events is `exp(-m)`.

## Examples

### Basic Examples

```ts
pdtri(2, 0.5); // => 2.6740603137235626
```

### Applications

For a probability of one half of observing no events, the expected count is the natural logarithm of 2.

```ts
pdtri(0, 0.5); // => 0.6931471805599453
```

## See Also

[`pdtrik`](pdtrik.md).
