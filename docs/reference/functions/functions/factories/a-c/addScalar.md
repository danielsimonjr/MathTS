# addScalar

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-01.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-01.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
addScalar(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
addScalar(...args: unknown[]): unknown
```

**See Also:** [`acoth`](acoth.md) · [`acsch`](acsch.md) · [`asech`](asech.md) · [`clone`](clone.md) · [`coth`](coth.md) · [`csch`](csch.md) · [`erf`](../d-h/erf.md) · [`filter`](../d-h/filter.md)

<!-- END GENERATED -->

Add two scalar values with typed dispatch over the numeric types.

## Details

- The signatures cover `number`, `bigint`, `Complex`, `Fraction`, `BigNumber`, `Unit`, `string` and `boolean`, so `addScalar(complex(1, 2), complex(3, 4))` returns the exact complex sum without a promotion step.
- It is the scalar-only factory: array or matrix inputs are not dispatched, and the element-wise addition of collections belongs to the expression layer's `add`.
- The function is what the factory layer binds as `add` for scalar-element matrices, which keeps the decomposition factories working over plain `number[][]` data.

## Examples

### Basic Examples

```ts
addScalar(2, 3); // => 5
addScalar(complex(1, 2), complex(3, 4)).toString(); // => "4 + 6i"
```

## See Also

[`subtractScalar`](../s-t/subtractScalar.md) and [`multiplyScalar`](../m-r/multiplyScalar.md) complete the scalar elementwise trio.
