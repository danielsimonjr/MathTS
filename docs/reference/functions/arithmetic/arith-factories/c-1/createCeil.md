# createCeil

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-factories/rounding/ceil.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-factories/rounding/ceil.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createCeil(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that creates the `ceil` typed function.

## Details

- `createCeil(scope)` builds the ceiling function.
- Its dependencies are `typed`, `config`, `round`, `matrix`, `isZero`, `zeros`, and `DenseMatrix`.
- The created function supports a decimal count and valueless-unit targets; matrices map element-wise.

## Examples

### Basic Examples

```ts
const ceil = createCeil({ typed, config: config(), round, matrix, isZero, zeros, DenseMatrix });
ceil(3.2); // => 4
```

### Scope

```ts
const ceil = createCeil({ typed, config: config(), round, matrix, isZero, zeros, DenseMatrix });
ceil([3.2, 3.8, -4.7]); // => [4, 4, -4]
```

### Properties and Relations

```ts
const ceil = createCeil({ typed, config: config(), round, matrix, isZero, zeros, DenseMatrix });
ceil(3.212, 2); // => 3.22
```

## See Also

[`ceil`](../../arith-dispatch/a-l/ceil.md), [`createFloor`](createFloor.md), [`createFix`](createFix.md), and [`createRound`](createRound.md).
