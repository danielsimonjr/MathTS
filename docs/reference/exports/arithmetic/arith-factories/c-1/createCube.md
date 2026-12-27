# createCube

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-factories/powers-roots/cube.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-factories/powers-roots/cube.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createCube(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that creates the `cube` typed function.

## Details

- `createCube(scope)` builds `x * x * x` for numbers, `bigint`, `Complex`, `BigNumber`, `Fraction`, and `Unit`.
- The only dependency is `typed`.
- The created function is scalar; map it over a collection explicitly.

## Examples

### Basic Examples

```ts
const cube = createCube({ typed });
cube(2); // => 8
```

### Scope

```ts
const cube = createCube({ typed });
cube(3); // => 27
```

### Properties and Relations

```ts
const cube = createCube({ typed });
cube(-2); // => -8
```

## See Also

[`cube`](../../arith-dispatch/a-l/cube.md), [`createSquare`](createSquare.md), [`createCbrt`](createCbrt.md), and [`createPow`](createPow.md).
