# FiniteFieldElement

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/finite-fields/finite-field-core.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/finite-fields/finite-field-core.ts)

**Surfaces:** functions export

**Usage**

```ts
FiniteFieldElement(field: FiniteFieldObject, value: number | bigint | readonly (number | bigint)[]): FiniteFieldValue
```

**See Also:** [`FiniteField`](FiniteField.md) · [`PrimitivePolynomialQ`](../p-q/PrimitivePolynomialQ.md)
<!-- END GENERATED -->

An element of a finite field with its arithmetic.

## Details

- `FiniteFieldElement(F, coefficients)` builds an element of the field `F` from its coefficients, lowest degree first, or from the base-`p` digits of an integer; `F.element(...)` builds the same.
- Elements add, subtract, multiply and divide, and carry `inverse()`, `pow(k)`, `toString()` and the multiplicative order; `pow` with a negative power needs a non-zero element.

## Examples

### Basic Examples

```ts
const F = FiniteField(2, 3);
FiniteFieldElement(F, [0, 1]).toString(); // => 'g'
FiniteFieldElement(F, 2).pow(3).toString(); // => 'g + 1'
```

## See Also

[`FiniteField`](FiniteField.md), [`FiniteFieldElementTrace`](FiniteFieldElementTrace.md), [`FiniteFieldElementNorm`](FiniteFieldElementNorm.md).
