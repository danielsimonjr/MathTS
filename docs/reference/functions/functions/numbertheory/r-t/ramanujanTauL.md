# ramanujanTauL

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/ramanujan.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/ramanujan.ts)

**Surfaces:** functions export

**Usage**

```ts
ramanujanTauL(s: number): number
ramanujanTauL(s: Complex): Complex
ramanujanTauL(s: number | Complex): number | Complex
```

**See Also:** [`ramanujanTau`](ramanujanTau.md) · [`ramanujanTauTheta`](ramanujanTauTheta.md) · [`ramanujanTauZ`](ramanujanTauZ.md)
<!-- END GENERATED -->

Evaluate the Ramanujan tau L-function and its analytic continuation.

## Details

- `ramanujanTauL(s)` is `Σ tau(n)/n^s`; a real argument returns a number and a `Complex` argument returns a `Complex`.
- The continuation gives trivial zeros at `0, -1, -2, ...` and the limit 1 at `+Infinity`.
- `NaN` and `-Infinity` give `NaN`.

## Examples

### Basic Examples

```ts
ramanujanTauL(6); // => 0.7921228386460293
ramanujanTauL(0); // => 0
```

### Scope

```ts
ramanujanTauL(14); // => 0.998583063162742
ramanujanTauL(Infinity); // => 1
```

## See Also

[`ramanujanTau`](ramanujanTau.md) for the coefficients, [`ramanujanTauZ`](ramanujanTauZ.md) for the Hardy Z-function, and [`dirichletL`](../c-e/dirichletL.md) for another L-function.
