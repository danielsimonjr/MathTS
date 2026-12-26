# createSubtract

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-factories/basic-ops/subtract.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-factories/basic-ops/subtract.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createSubtract(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that creates the `subtract` typed function.

## Details

- `createSubtract(scope)` builds `x - y` for scalars and element-wise for matrices.
- Its dependencies are `typed`, `matrix`, `subtractScalar`, and `DenseMatrix`.
- With `nodeOperations` in the scope, `Node` operands produce an `OperatorNode`.

## Examples

### Basic Examples

```ts
const subtract = createSubtract({ typed, matrix, subtractScalar, DenseMatrix });
subtract(5.3, 2); // => 3.3
```

### Scope

```ts
const subtract = createSubtract({ typed, matrix, subtractScalar, DenseMatrix });
subtract([5, 7, 4], 4); // => [1, 3, 0]
```

### Properties and Relations

```ts
const subtract = createSubtract({ typed, matrix, subtractScalar, DenseMatrix });
subtract(5, 2); // => 3
```

## See Also

[`subtract`](../../arith-dispatch/m-s/subtract.md), `createAdd`, [`createUnaryMinus`](../c-2/createUnaryMinus.md), and [`createDivide`](createDivide.md).
