# acsch

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-01.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-01.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
acsch(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
acsch(...args: unknown[]): unknown
```

**See Also:** [`acoth`](acoth.md) · [`addScalar`](addScalar.md) · [`asech`](asech.md) · [`clone`](clone.md) · [`coth`](coth.md) · [`csch`](csch.md) · [`erf`](../d-h/erf.md) · [`filter`](../d-h/filter.md)

<!-- END GENERATED -->

Inverse hyperbolic cosecant of a value.

## Details

- `acsch(x) = asinh(1/x)`; the real function is defined for every non-zero real number and an odd function, `acsch(-x) = -acsch(x)`.
- `acsch(0)` returns `Infinity`; a `Complex` input goes through the complex method, and a `BigNumber` input goes through the decimal instance method so the extra digits survive.
- As an activated factory of the typed-dispatch layer it carries scalar signatures; a matrix argument throws a typed-dispatch error.

## Examples

### Basic Examples

```ts
acsch(2); // => 0.48121182505960347
acsch(0.5); // => 1.4436354751788103
acsch(0); // => Infinity
```

## See Also

[`acoth`](acoth.md) and [`asech`](asech.md) are the sibling reciprocals, and [`csch`](csch.md) is the forward hyperbolic cosecant.
