# createHypot

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-factories/powers-roots/hypot.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-factories/powers-roots/hypot.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createHypot(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that creates the `hypot` typed function.

## Details

- `createHypot(scope)` builds a scaled `sqrt(a^2 + b^2 + ...)` function.
- Its dependencies are `typed`, `abs`, `addScalar`, `divideScalar`, `multiplyScalar`, `sqrt`, `smaller`, and `isPositive`.
- The created function accepts separate values or one array; an array is flattened to one result.

## Examples

### Basic Examples

```ts
const hypot = createHypot({
  typed,
  abs,
  addScalar,
  divideScalar,
  multiplyScalar,
  sqrt,
  smaller,
  isPositive,
});
hypot(3, 4); // => 5
```

### Scope

```ts
const hypot = createHypot({
  typed,
  abs,
  addScalar,
  divideScalar,
  multiplyScalar,
  sqrt,
  smaller,
  isPositive,
});
hypot([3, 4, 5]); // => 7.0710678118654755
```

### Properties and Relations

```ts
const hypot = createHypot({
  typed,
  abs,
  addScalar,
  divideScalar,
  multiplyScalar,
  sqrt,
  smaller,
  isPositive,
});
hypot(-2); // => 2
```

## See Also

[`hypot`](../../../trigonometry/trig-dispatch/c-s/hypot.md), [`createNorm`](createNorm.md), and [`createAbs`](createAbs.md).
