# nrdtrisd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/noncentral-discrete-inverses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/noncentral-discrete-inverses.ts)

**Surfaces:** functions export

**Usage**

```ts
nrdtrisd(mn: number, p: number, x: number): number
```

**See Also:** [`nbdtrc`](nbdtrc.md) · [`nbdtri`](nbdtri.md) · [`nbdtrik`](nbdtrik.md) · [`nbdtrin`](nbdtrin.md) · [`ncfdtri`](ncfdtri.md) · [`ncfdtridfd`](ncfdtridfd.md) · [`ncfdtridfn`](ncfdtridfn.md) · [`ncfdtrinc`](ncfdtrinc.md)
<!-- END GENERATED -->

Inverse of the normal CDF with respect to the standard deviation: solves `Φ((x − μ)/σ) = p` for `σ` (`scipy.special.nrdtrisd` parity).

## Details

- A `p` of exactly `0.5` with `x = μ` matches at every σ; the search returns Infinity.

## Examples

### Basic Examples

```ts
nrdtrisd(1, 0.8413447460685429, 2); // => 1
```

## See Also

[`nrdtrimn`](nrdtrimn.md).
