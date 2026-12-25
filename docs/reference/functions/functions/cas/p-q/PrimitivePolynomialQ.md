# PrimitivePolynomialQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/finite-fields/finite-field-core.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/finite-fields/finite-field-core.ts)

**Surfaces:** functions export

**Usage**

```ts
PrimitivePolynomialQ(polynomial: string | readonly (number | bigint)[], p: number | bigint): boolean
```

**See Also:** [`FiniteField`](../f-1/FiniteField.md) · [`FiniteFieldElement`](../f-1/FiniteFieldElement.md)
<!-- END GENERATED -->

Whether a polynomial over a finite field is primitive.

## Details

- `PrimitivePolynomialQ(poly, p)` is true when the polynomial is irreducible and its root generates the multiplicative group of `GF(p^d)`.
- `poly` is the coefficient list (lowest degree first) or a polynomial text; `p` is the characteristic, a prime.

## Examples

### Basic Examples

```ts
PrimitivePolynomialQ(FiniteField(3, 2).modulus, 3); // => true
```

## See Also

[`IrreduciblePolynomialQ`](../i-1/IrreduciblePolynomialQ.md), [`FiniteField`](../f-1/FiniteField.md), [`Cyclotomic`](../c-1/Cyclotomic.md).
