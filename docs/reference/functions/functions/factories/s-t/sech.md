# sech

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-01.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-01.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
sech(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
sech(...args: unknown[]): unknown
```

**See Also:** [`acoth`](../a-c/acoth.md) · [`acsch`](../a-c/acsch.md) · [`addScalar`](../a-c/addScalar.md) · [`asech`](../a-c/asech.md) · [`clone`](../a-c/clone.md) · [`coth`](../a-c/coth.md) · [`csch`](../a-c/csch.md) · [`erf`](../d-h/erf.md)
<!-- END GENERATED -->

Hyperbolic secant of a value.

## Details

- `sech(x) = 1/cosh(x)`; real inputs give real outputs in `(0, 1]`, and `sech(0)` is `1`.
- A `Complex` input uses the complex method, a `BigNumber` input the decimal instance method, and a matrix argument throws a typed-dispatch error.

## Examples

### Basic Examples

```ts
sech(1); // => 0.6480542736638855
sech(0); // => 1
```

## See Also

[`csch`](../a-c/csch.md) and [`coth`](../a-c/coth.md) are the sibling reciprocals, and [`asech`](../a-c/asech.md) is its inverse.
