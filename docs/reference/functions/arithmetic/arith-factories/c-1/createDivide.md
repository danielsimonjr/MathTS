# createDivide

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-factories/basic-ops/divide.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-factories/basic-ops/divide.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createDivide(scope: Record<string, unknown>): (...args: unknown[]) => unknown
```

<!-- END GENERATED -->

Factory that creates the `divide` typed function.

## Details

- `createDivide(scope)` builds the quotient function `x / y`.
- Its dependencies are `typed`, `matrix`, `multiply`, `divideScalar`, `inv`, `DenseMatrix`, `pinv`, and `nodeOperations`.
- Matrix division uses the pseudoinverse: `x / y` becomes `x * pinv(y)`.

## Examples

### Basic Examples

```ts
const divide = createDivide({
  typed,
  matrix,
  multiply,
  divideScalar,
  inv,
  DenseMatrix,
  pinv,
  nodeOperations,
});
divide(2, 3); // => 0.6666666666666666
```

### Scope

```ts
const divide = createDivide({
  typed,
  matrix,
  multiply,
  divideScalar,
  inv,
  DenseMatrix,
  pinv,
  nodeOperations,
});
divide([1, 2], 2); // => [0.5, 1]
```

### Properties and Relations

```ts
const divide = createDivide({
  typed,
  matrix,
  multiply,
  divideScalar,
  inv,
  DenseMatrix,
  pinv,
  nodeOperations,
});
divide(5, 2); // => 2.5
```

## See Also

[`divide`](../../arith-dispatch/a-l/divide.md), `createMultiply`, and `createInv`.
