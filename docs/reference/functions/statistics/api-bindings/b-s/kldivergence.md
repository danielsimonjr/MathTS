# kldivergence

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/api-bindings/bindings.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/api-bindings/bindings.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
kldivergence(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
kldivergence(...args: unknown[]): unknown
```

**See Also:** [`corr`](corr.md) · [`gamma`](gamma.md) · [`mad`](mad.md) · [`median`](median.md) · [`mode`](mode.md) · [`prod`](prod.md) · [`quantileSeq`](quantileSeq.md)
<!-- END GENERATED -->

Kullback-Leibler divergence `D(P || Q)` of two discrete distributions.

## Details

- `kldivergence(P, Q)` takes two probability vectors of equal length; the base is the natural logarithm, so the unit is the nat.

## Examples

### Basic Examples

```ts
kldivergence([0.5, 0.5], [0.9, 0.1]); // => 0.5108256237659907
```

## See Also

[`jsDivergence`](jsDivergence.md) is the symmetric form; [`entropy`](entropy.md) is the self-divergence.
