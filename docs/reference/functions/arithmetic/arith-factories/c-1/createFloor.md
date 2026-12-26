# createFloor

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-factories/rounding/floor.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-factories/rounding/floor.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createFloor(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that creates the `floor` typed function.

## Details

- `createFloor(scope)` builds the round-toward-minus-infinity function.
- Its dependencies are `typed`, `config`, `round`, `matrix`, `isZero`, `zeros`, and `DenseMatrix`.
- The created function supports a decimal count and valueless-unit targets; matrices map element-wise.

## Examples

### Basic Examples

```ts
const floor = createFloor({ typed, config: config(), round, matrix, isZero, zeros, DenseMatrix });
floor(3.8); // => 3
floor(-4.2); // => -5
```

### Scope

```ts
const floor = createFloor({ typed, config: config(), round, matrix, isZero, zeros, DenseMatrix });
floor([3.2, 3.8, -4.7]); // => [3, 3, -5]
```

### Properties and Relations

```ts
const floor = createFloor({ typed, config: config(), round, matrix, isZero, zeros, DenseMatrix });
floor(3.288, 2); // => 3.28
```

## See Also

[`floor`](../../arith-dispatch/a-l/floor.md), [`createCeil`](createCeil.md), [`createFix`](createFix.md), and [`createRound`](createRound.md).
