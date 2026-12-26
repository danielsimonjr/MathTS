# createMod

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-factories/integer/mod.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-factories/integer/mod.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createMod(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that creates the `mod` typed function.

## Details

- `createMod(scope)` builds the floored modulus `x - y * floor(x / y)`.
- Its dependencies are `typed`, `config`, `round`, `matrix`, `isZero`, `zeros`, and `DenseMatrix`.
- The result has the sign of the divisor; matrices map element-wise.

## Examples

### Basic Examples

```ts
const mod = createMod({ typed, config: config(), round, matrix, isZero, zeros, DenseMatrix });
mod(8, 3); // => 2
```

### Scope

```ts
const mod = createMod({ typed, config: config(), round, matrix, isZero, zeros, DenseMatrix });
mod([8, 11], 3); // => [2, 2]
```

### Properties and Relations

```ts
const mod = createMod({ typed, config: config(), round, matrix, isZero, zeros, DenseMatrix });
mod(-8, 3); // => 1
```

## See Also

[`mod`](../../arith-dispatch/m-s/mod.md), [`createFloor`](createFloor.md), [`createGcd`](createGcd.md), and [`createLcm`](createLcm.md).
