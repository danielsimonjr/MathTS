# erf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-01.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-01.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
erf(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
erf(...args: unknown[]): unknown
```

**See Also:** [`acoth`](../a-c/acoth.md) · [`acsch`](../a-c/acsch.md) · [`addScalar`](../a-c/addScalar.md) · [`asech`](../a-c/asech.md) · [`clone`](../a-c/clone.md) · [`coth`](../a-c/coth.md) · [`csch`](../a-c/csch.md) · [`filter`](filter.md)
<!-- END GENERATED -->

Error function of a value.

## Details

- `erf(x)` is the integral of the standard normal density from `-x` to `x`; real inputs give real outputs in `(-1, 1)`, `erf(0)` is `0`.
- A `Complex` input computes through the complex formula, and a `BigNumber` input keeps the decimal precision.
- As a scalar factory a matrix argument throws a typed-dispatch error rather than mapping entry-wise.

## Examples

### Basic Examples

```ts
erf(0); // => 0
erf(1); // => 0.8427007929497148
```

## See Also

The complement [`erfc`](../../../statistics/probability-laws/b-w/erfc.md) and the inverse live in the special functions of the typed dispatch layer.
