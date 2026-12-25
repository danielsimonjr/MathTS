# subtractScalar

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-01.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-01.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
subtractScalar(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
subtractScalar(...args: unknown[]): unknown
```

**See Also:** [`acoth`](../a-c/acoth.md) · [`acsch`](../a-c/acsch.md) · [`addScalar`](../a-c/addScalar.md) · [`asech`](../a-c/asech.md) · [`clone`](../a-c/clone.md) · [`coth`](../a-c/coth.md) · [`csch`](../a-c/csch.md) · [`erf`](../d-h/erf.md)
<!-- END GENERATED -->

Subtract two scalar values with typed dispatch over the numeric types.

## Details

- The signatures cover `number`, `bigint`, `Complex`, `Fraction`, `BigNumber` and `Unit`; the scalar-only factory does not dispatch collections, which belong to the expression layer's element-wise subtraction.
- The decomposition factories bind this as their `subtract` dependency for the scalar-element paths.

## Examples

### Basic Examples

```ts
subtractScalar(5, 2); // => 3
subtractScalar(complex(3, 1), complex(1, 1)).toString(); // => "2"
```

## See Also

[`addScalar`](../a-c/addScalar.md) and [`multiplyScalar`](../m-r/multiplyScalar.md) complete the scalar trio, and the element-wise difference over arrays is the expression layer's [`subtract`](../../../arithmetic/arith-dispatch/m-s/subtract.md).
