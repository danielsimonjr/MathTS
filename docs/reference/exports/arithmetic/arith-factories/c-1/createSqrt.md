# createSqrt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-factories/powers-roots/sqrt.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-factories/powers-roots/sqrt.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createSqrt(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that creates the `sqrt` typed function.

## Details

- `createSqrt(scope)` builds the square-root function with complex promotion for negative real inputs.
- Its dependencies are `Complex`, `config`, and `typed`.
- The created function supports `bigint`, `BigNumber`, `Fraction`, and `Unit` inputs.

## Examples

### Basic Examples

```ts
const sqrt = createSqrt({ Complex, config: config(), typed });
sqrt(25); // => 5
```

### Scope

```ts
const sqrt = createSqrt({ Complex, config: config(), typed });
sqrt(2.25); // => 1.5
```

### Properties and Relations

```ts
const sqrt = createSqrt({ Complex, config: config(), typed });
sqrt(-4).im; // => 2
```

## See Also

[`sqrt`](../../arith-dispatch/m-s/sqrt.md), [`createSquare`](createSquare.md), [`createCbrt`](createCbrt.md), and [`createNthRoot`](createNthRoot.md).
