# nctdtrinc

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/noncentral-discrete-inverses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/noncentral-discrete-inverses.ts)

**Surfaces:** functions export

**Usage**

```ts
nctdtrinc(df: number, p: number, t: number): number
```

**See Also:** [`nbdtrc`](nbdtrc.md) · [`nbdtri`](nbdtri.md) · [`nbdtrik`](nbdtrik.md) · [`nbdtrin`](nbdtrin.md) · [`ncfdtri`](ncfdtri.md) · [`ncfdtridfd`](ncfdtridfd.md) · [`ncfdtridfn`](ncfdtridfn.md) · [`ncfdtrinc`](ncfdtrinc.md)
<!-- END GENERATED -->

Inverse of the noncentral t CDF with respect to the noncentrality: solves `CDF(t; df, nc) = p` for `nc` (`scipy.special.nctdtrinc` parity).

## Details

- A value can be negative: the noncentrality shifts the distribution's location.

## Examples

### Basic Examples

```ts
nctdtrinc(2, 0.9, 1.142418071780239); // => -0.4286117195031244
```

## See Also

[`nctdtrit`](nctdtrit.md).
