# createNthRoot

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-factories/powers-roots/nthRoot.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-factories/powers-roots/nthRoot.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createNthRoot(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that creates the `nthRoot` typed function.

## Details

- `createNthRoot(scope)` builds the principal n-th-root function.
- Its dependencies are `typed`, `matrix`, and `BigNumber`.
- The created function rejects `Complex` input; matrices map element-wise.

## Examples

### Basic Examples

```ts
const nthRoot = createNthRoot({ typed, matrix, BigNumber });
nthRoot(64, 3); // => 3.9999999999999996
```

### Scope

```ts
const nthRoot = createNthRoot({ typed, matrix, BigNumber });
nthRoot(9, 2); // => 3
```

### Properties and Relations

```ts
const nthRoot = createNthRoot({ typed, matrix, BigNumber });
nthRoot(16, 4); // => 2
```

## See Also

[`nthRoot`](../../arith-dispatch/m-s/nthRoot.md), [`createSqrt`](createSqrt.md), [`createCbrt`](createCbrt.md), and [`createPow`](createPow.md).
