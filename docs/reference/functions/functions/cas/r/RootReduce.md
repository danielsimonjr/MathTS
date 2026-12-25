# RootReduce

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/equation-solving/root-forms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/equation-solving/root-forms.ts)

**Surfaces:** functions export

**Usage**

```ts
RootReduce(value: string | number | AlgebraicRoot): AlgebraicRoot
```

**See Also:** [`NRoots`](../n-o/NRoots.md) · [`NSolve`](../n-o/NSolve.md) · [`Roots`](Roots.md) · [`ToRadicals`](../t-z/ToRadicals.md)
<!-- END GENERATED -->

One root of the minimal polynomial of an algebraic constant.

## Details

- `RootReduce(value)` reduces an exact constant to a `Root` object of its primitive irreducible integer polynomial; `.poly` holds the coefficients, lowest degree first, and the degree equals the degree of the number (1 for a rational).
- `value` may hold rational numbers, `i`, radicals (nested too), `sin`, `cos` and `tan` of rational multiples of `pi`, and `Root([c0, c1, ...], k)` texts.
- Throws a RangeError when the number is not algebraic in this sense, or needs a field of degree above 64.

## Examples

### Basic Examples

```ts
RootReduce('sqrt(2) + sqrt(3)').poly; // => [1, 0, -10, 0, 1]
RootReduce('cos(2*pi/7)').poly; // => [-1, -4, 4, 8]
```

## See Also

[`RootApproximant`](RootApproximant.md), [`ToRadicals`](../t-z/ToRadicals.md), [`ToNumberField`](../t-z/ToNumberField.md), [`IsolatingInterval`](../i-1/IsolatingInterval.md).
