# createTanh

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-factories/hyperbolic/tanh.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-factories/hyperbolic/tanh.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createTanh(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that creates the `tanh` typed function.

## Details

- `createTanh(scope)` builds hyperbolic tangent for a number, `Complex`, or `BigNumber`.
- The only dependency is `typed`.
- The created function is scalar and does not apply to matrices.

## Examples

### Basic Examples

```ts
const tanh = createTanh({ typed });
tanh(0.5); // => 0.46211715726000974
```

### Scope

```ts
const tanh = createTanh({ typed });
tanh(0); // => 0
```

### Properties and Relations

```ts
const tanh = createTanh({ typed });
tanh(1); // => 0.7615941559557649
```

## See Also

[`tanh`](../../../arithmetic/arith-dispatch/t-v/tanh.md), [`createSinh`](createSinh.md), [`createCosh`](createCosh.md), and [`createAtanh`](createAtanh.md).
