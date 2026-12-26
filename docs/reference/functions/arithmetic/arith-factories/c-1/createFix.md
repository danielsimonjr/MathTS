# createFix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-factories/rounding/fix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-factories/rounding/fix.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createFix(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that creates the `fix` typed function.

## Details

- `createFix(scope)` builds the round-toward-zero function.
- Its dependencies are `typed`, `Complex`, `matrix`, `ceil`, `floor`, `isZero`, `zeros`, and `DenseMatrix`.
- The created function supports a decimal count and valueless-unit targets; matrices map element-wise.

## Examples

### Basic Examples

```ts
const fix = createFix({ typed, Complex, matrix, ceil, floor, isZero, zeros, DenseMatrix });
fix(3.8); // => 3
fix(-4.7); // => -4
```

### Scope

```ts
const fix = createFix({ typed, Complex, matrix, ceil, floor, isZero, zeros, DenseMatrix });
fix([-3.7, 3.7]); // => [-3, 3]
```

### Properties and Relations

```ts
const fix = createFix({ typed, Complex, matrix, ceil, floor, isZero, zeros, DenseMatrix });
fix(3.212, 2); // => 3.21
```

## See Also

[`fix`](../../arith-dispatch/a-l/fix.md), [`createFloor`](createFloor.md), [`createCeil`](createCeil.md), and [`createRound`](createRound.md).
