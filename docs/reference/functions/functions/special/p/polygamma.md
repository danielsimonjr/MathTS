# polygamma

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/polygamma-orthopoly.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/polygamma-orthopoly.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
polygamma(n: number, x: number): number
polygamma(n: number, x: Complex): Complex
polygamma(n: number, x: number | Complex): number | Complex
```

**See Also:** [`gegenbauerC`](../f-g/gegenbauerC.md) · [`jacobiP`](../j/jacobiP.md) · [`trigamma`](../t-v/trigamma.md)
<!-- END GENERATED -->

The `n`-th derivative of the digamma function.

## Details

- `polygamma(n, x)` shifts the argument up by the recurrence `psi^n(x) = psi^n(x+m) + (-1)^(n+1) n! sum 1/(x+k)^(n+1)` until the Bernoulli asymptotic expansion converges (DLMF 5.15.8), so the arguments near the poles stay accurate.

## Examples

### Basic Examples

```ts
polygamma(1, 2); // => 0.6449340668482265
polygamma(2, 1); // => -2.404113806319188
```

### Properties and Relations

```ts
polygamma(1, 2) === trigamma(2); // => true
```

## See Also

[`trigamma`](../t-v/trigamma.md).
