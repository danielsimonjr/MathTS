# MarcumQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/marcum-q.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/marcum-q.ts)

**Surfaces:** functions export

**Usage**

```ts
MarcumQ(m: number, a: number, b: number, c?: number): number
```

<!-- END GENERATED -->

Generalised Marcum Q-function `Q_m(a, b)`, the Wolfram argument order.

## Details

- Wolfram `MarcumQ[m, a, b]` maps to the call `MarcumQ(a, b, m)` here: the order `m` is the third argument. It is the tail of the noncentral chi-square distribution, and the noncentral form of `gammainc` keeps the small tails exact instead of subtracting near values.

## Examples

### Basic Examples

```ts
MarcumQ(1, 0.5, 1); // => 0.6427142302725561
```

## See Also

[`kolmogorov`](../k-1/kolmogorov.md).
