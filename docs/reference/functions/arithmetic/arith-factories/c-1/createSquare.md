# createSquare

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-factories/powers-roots/square.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-factories/powers-roots/square.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createSquare(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that creates the `square` typed function.

## Details

- `createSquare(scope)` builds `x * x` for numbers, `Complex`, `BigNumber`, `bigint`, `Fraction`, and `Unit`.
- The only dependency is `typed`.
- The created function is scalar; use `map` for element-wise evaluation.

## Examples

### Basic Examples

```ts
const square = createSquare({ typed });
square(3); // => 9
```

### Scope

```ts
const square = createSquare({ typed });
square(3n); // => 9n
```

### Properties and Relations

```ts
const square = createSquare({ typed });
square(-3); // => 9
```

## See Also

[`square`](../../arith-dispatch/m-s/square.md), [`createCube`](createCube.md), [`createSqrt`](createSqrt.md), and `createMultiply`.
