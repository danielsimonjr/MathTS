# Hyperfactorial

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/hyperfactorial.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/hyperfactorial.ts)

**Surfaces:** functions export

**Usage**

```ts
Hyperfactorial(z: ScalarOrComplex): number | Complex
```

<!-- END GENERATED -->

The hyperfactorial `H(z)`, continued off the non-negative integers.

## Details

- At a non-negative integer `n`, `H(n) = 1^1 2^2 ... n^n` (Wolfram `Hyperfactorial`); `H(3) = 108` and `H(4) = 27648`.
- Elsewhere the call evaluates the analytic continuation, which runs over complex arguments too.

## Examples

### Basic Examples

```ts
Hyperfactorial(3); // => 108
Hyperfactorial(4); // => 27648
```

## See Also

[`barnesG`](../b/barnesG.md) · [`factorial`](../../../statistics/counting/b-s/factorial.md)
