# createExp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-factories/powers-roots/exp.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-factories/powers-roots/exp.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createExp(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that creates the `exp` typed function.

## Details

- `createExp(scope)` builds the natural exponential for numbers, `Complex`, and `BigNumber`.
- The only dependency is `typed`.
- The created function is scalar; use `map` for element-wise evaluation.

## Examples

### Basic Examples

```ts
const exp = createExp({ typed });
exp(2); // => 7.38905609893065
```

### Scope

```ts
const exp = createExp({ typed });
exp(0); // => 1
```

### Properties and Relations

```ts
const exp = createExp({ typed });
exp(1); // => 2.718281828459045
```

## See Also

[`exp`](../../arith-dispatch/a-l/exp.md), [`createExpm1`](createExpm1.md), [`createLog`](createLog.md), and [`createPow`](createPow.md).
