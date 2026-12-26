# createNorm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-factories/basic-ops/norm.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-factories/basic-ops/norm.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createNorm(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that creates the `norm` typed function.

## Details

- `createNorm(scope)` builds scalar, vector, and matrix norms.
- Its dependencies are `typed`, `abs`, `add`, `pow`, `conj`, `sqrt`, `multiply`, `isZero`, `larger`, `smaller`, `matrix`, `ctranspose`, and `eigs`.
- The default is the 2-norm; vectors accept `Infinity`, `-Infinity`, and finite `p`; matrices accept `'fro'` and `'inf'`.

## Examples

### Basic Examples

```ts
const norm = createNorm({
  typed,
  abs,
  add,
  pow,
  conj,
  sqrt,
  multiply,
  isZero,
  larger,
  smaller,
  matrix,
  ctranspose,
  eigs,
});
norm([3, 4]); // => 5
```

### Scope

```ts
const norm = createNorm({
  typed,
  abs,
  add,
  pow,
  conj,
  sqrt,
  multiply,
  isZero,
  larger,
  smaller,
  matrix,
  ctranspose,
  eigs,
});
norm([1, 2, -3], Infinity); // => 3
```

### Properties and Relations

```ts
const norm = createNorm({
  typed,
  abs,
  add,
  pow,
  conj,
  sqrt,
  multiply,
  isZero,
  larger,
  smaller,
  matrix,
  ctranspose,
  eigs,
});
norm(
  [
    [1, 2],
    [3, 4],
  ],
  'fro'
); // => 5.477225575051661
```

## See Also

[`norm`](../../arith-dispatch/m-s/norm.md), [`createAbs`](createAbs.md), [`createHypot`](createHypot.md), and [`createSqrt`](createSqrt.md).
