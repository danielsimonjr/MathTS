# createRound

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-factories/rounding/round.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-factories/rounding/round.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createRound(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that creates the `round` typed function.

## Details

- `createRound(scope)` builds the round-to-nearest function with half-away-from-zero ties.
- Its dependencies are `typed`, `config`, `matrix`, `isZero`, `zeros`, `BigNumber`, and `DenseMatrix`.
- The created function supports a decimal count and valueless-unit targets; matrices map element-wise.

## Examples

### Basic Examples

```ts
const round = createRound({
  typed,
  config: config(),
  matrix,
  isZero,
  zeros,
  BigNumber,
  DenseMatrix,
});
round(3.22); // => 3
round(3.82); // => 4
```

### Scope

```ts
const round = createRound({
  typed,
  config: config(),
  matrix,
  isZero,
  zeros,
  BigNumber,
  DenseMatrix,
});
round([3.2, 3.8, -4.7]); // => [3, 4, -5]
```

### Properties and Relations

```ts
const round = createRound({
  typed,
  config: config(),
  matrix,
  isZero,
  zeros,
  BigNumber,
  DenseMatrix,
});
round(Math.PI, 3); // => 3.142
```

## See Also

[`round`](../../arith-dispatch/m-s/round.md), [`createFloor`](createFloor.md), [`createCeil`](createCeil.md), and [`createFix`](createFix.md).
