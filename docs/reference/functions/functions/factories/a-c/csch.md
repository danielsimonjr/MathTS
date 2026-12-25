# csch

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-01.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-01.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
csch(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
csch(...args: unknown[]): unknown
```

**See Also:** [`acoth`](acoth.md) · [`acsch`](acsch.md) · [`addScalar`](addScalar.md) · [`asech`](asech.md) · [`clone`](clone.md) · [`coth`](coth.md) · [`erf`](../d-h/erf.md) · [`filter`](../d-h/filter.md)
<!-- END GENERATED -->

Hyperbolic cosecant of a value.

## Details

- `csch(x) = 1/sinh(x)`; real inputs give real outputs and the odd symmetry `csch(-x) = -csch(x)`.
- `csch(0)` is `Infinity` from the division; a `Complex` input uses the complex method, a `BigNumber` input the decimal instance method, and a matrix argument throws a typed-dispatch error.

## Examples

### Basic Examples

```ts
csch(2); // => 0.2757205647717832
csch(0); // => Infinity
```

## See Also

[`sech`](../s-t/sech.md) and [`coth`](coth.md) are the sibling reciprocals, and [`acsch`](acsch.md) is its inverse.
