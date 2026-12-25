# asech

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-01.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-01.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
asech(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
asech(...args: unknown[]): unknown
```

**See Also:** [`acoth`](acoth.md) · [`acsch`](acsch.md) · [`addScalar`](addScalar.md) · [`clone`](clone.md) · [`coth`](coth.md) · [`csch`](csch.md) · [`erf`](../d-h/erf.md) · [`filter`](../d-h/filter.md)

<!-- END GENERATED -->

Inverse hyperbolic secant of a value.

## Details

- The real function is defined for `0 < x <= 1`; `asech(x) = acosh(1/x)`.
- A number outside the real domain returns a `Complex` (read from the same branch as mathjs), so `asech(2)` returns a purely imaginary value.
- `BigNumber` inputs keep the extra digits through the decimal instance method; a matrix argument throws a typed-dispatch error.

## Examples

### Basic Examples

```ts
asech(0.5); // => 1.3169578969248166
const z = asech(2);
z.re; // => 0
z.im; // => 1.0471975511965979
```

## See Also

[`acoth`](acoth.md) and [`acsch`](acsch.md) are the sibling reciprocals, and [`sech`](../s-t/sech.md) is the forward hyperbolic secant.
