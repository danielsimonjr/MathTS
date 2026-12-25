# SymmetricPolynomial

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/polynomial-algebra/symmetric-polynomials.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/polynomial-algebra/symmetric-polynomials.ts)

**Surfaces:** functions export

**Usage**

```ts
SymmetricPolynomial(k: number, vars: readonly (string | number)[]): string
```

**See Also:** [`SymmetricReduction`](SymmetricReduction.md)
<!-- END GENERATED -->

A symmetric polynomial of a degree.

## Details

- `SymmetricPolynomial(k, vars)` returns the elementary `k`-th symmetric polynomial of the variables: the sum of the products of `k` distinct variables.

## Examples

### Basic Examples

```ts
SymmetricPolynomial(2, ['x', 'y']); // => 'x*y'
```

## See Also

[`SymmetricReduction`](SymmetricReduction.md), [`CoefficientRules`](../c-1/CoefficientRules.md), [`MonomialList`](../m/MonomialList.md).
