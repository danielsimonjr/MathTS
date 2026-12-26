# FiniteField

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/finite-fields/finite-field-core.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/finite-fields/finite-field-core.ts)

**Surfaces:** functions export

**Usage**

```ts
FiniteField(p: number | bigint, polynomial: number | string | readonly (number | bigint)[] = 1, options: FiniteFieldOptions = {}): FiniteFieldObject
```

**See Also:** [`FiniteFieldElement`](FiniteFieldElement.md) · [`PrimitivePolynomialQ`](../p-q/PrimitivePolynomialQ.md)
<!-- END GENERATED -->

The finite field with p^d elements.

## Details

- `FiniteField(p, polynomial?, options?)` builds the field: `p` a prime characteristic, `polynomial` the degree `d` (default 1) or an irreducible polynomial over `GF(p)` as text or as a coefficient list, lowest degree first.
- Without a polynomial, the field polynomial is the monic primitive polynomial of degree `d` whose coefficients, read as the base-`p` digits of a number, give the smallest number, so the generator `g` generates the multiplicative group.
- `options.representation` is `'polynomial'` (default) or `'exponential'`; the exponential representation needs a primitive polynomial.
- The object carries `characteristic`, `degree`, `order` (`p^d`), `modulus` (the field polynomial's coefficients, lowest degree first), and `element(k)` or `element([c0, c1, ...])` for elements.
- Throws a RangeError when `p` is not prime or the polynomial is not irreducible (not primitive for the exponential representation).

## Examples

### Basic Examples

```ts
FiniteField(2, 3).modulus; // => [1n, 1n, 0n, 1n]
FiniteField(3, 'x^2 + 1').order; // => 9n
```

### Properties and Relations

```ts
FiniteField(2, 3).element(2).pow(3).toString(); // => 'g + 1'
```

## See Also

[`FiniteFieldElement`](FiniteFieldElement.md), [`ToFiniteField`](../t-z/ToFiniteField.md), [`FromFiniteField`](../f-2/FromFiniteField.md), [`FiniteFieldIndex`](FiniteFieldIndex.md).
