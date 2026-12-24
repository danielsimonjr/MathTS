# nbdtrc

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/noncentral-discrete-inverses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/noncentral-discrete-inverses.ts)

**Surfaces:** functions export

**Usage**

```ts
nbdtrc(k: number, n: number, p: number): number
```

**See Also:** [`nbdtri`](nbdtri.md) · [`nbdtrik`](nbdtrik.md) · [`nbdtrin`](nbdtrin.md) · [`ncfdtri`](ncfdtri.md) · [`ncfdtridfd`](ncfdtridfd.md) · [`ncfdtridfn`](ncfdtridfn.md) · [`ncfdtrinc`](ncfdtrinc.md) · [`nctdtridf`](nctdtridf.md)
<!-- END GENERATED -->

Negative binomial tail probability `P(X > k)` (`scipy.special.nbdtrc` parity).

## Details

- The complement of [`nbdtr`](nbdtr.md), computed in the tail for precision.

## Examples

### Basic Examples

```ts
nbdtrc(2, 3, 0.5); // => 0.5
```

## See Also

[`nbdtr`](nbdtr.md).
