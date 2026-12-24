# nbdtrin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/noncentral-discrete-inverses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/noncentral-discrete-inverses.ts)

**Surfaces:** functions export

**Usage**

```ts
nbdtrin(k: number, y: number, p: number): number
```

**See Also:** [`nbdtrc`](nbdtrc.md) · [`nbdtri`](nbdtri.md) · [`nbdtrik`](nbdtrik.md) · [`ncfdtri`](ncfdtri.md) · [`ncfdtridfd`](ncfdtridfd.md) · [`ncfdtridfn`](ncfdtridfn.md) · [`ncfdtrinc`](ncfdtrinc.md) · [`nctdtridf`](nctdtridf.md)
<!-- END GENERATED -->

Inverse of the negative binomial CDF with respect to a continuous success count: solves the tail identity for `n` (`scipy.special.nbdtrin` parity).

## Details

- Solves from the same tail identity as `nbdtrik`.
- No solution gives NaN.

## Examples

### Basic Examples

```ts
nbdtrin(2, 0.5, 0.5); // => 3
```

## See Also

[`nbdtrik`](nbdtrik.md).
