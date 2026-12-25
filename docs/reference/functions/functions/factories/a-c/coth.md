# coth

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-01.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-01.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
coth(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
coth(...args: unknown[]): unknown
```

**See Also:** [`acoth`](acoth.md) · [`acsch`](acsch.md) · [`addScalar`](addScalar.md) · [`asech`](asech.md) · [`clone`](clone.md) · [`csch`](csch.md) · [`erf`](../d-h/erf.md) · [`filter`](../d-h/filter.md)

<!-- END GENERATED -->

Hyperbolic cotangent of a value.

## Details

- `coth(x) = 1/tanh(x)`; real inputs give real outputs, and `coth(0)` is `Infinity` from the division, matching `1/0`.
- A `Complex` input uses the complex method and a `BigNumber` input the decimal instance method, so the datatype round-trips.
- As a scalar factory a matrix argument throws a typed-dispatch error.

## Examples

### Basic Examples

```ts
coth(2); // => 1.0373147207275482
coth(0); // => Infinity
```

## See Also

[`csch`](csch.md) and [`sech`](../s-t/sech.md) are the sibling reciprocals, and [`acoth`](acoth.md) is the inverse of this function.
