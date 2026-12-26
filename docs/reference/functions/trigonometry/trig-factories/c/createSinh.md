# createSinh

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-factories/hyperbolic/sinh.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-factories/hyperbolic/sinh.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createSinh(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that creates the `sinh` typed function.

## Details

- `createSinh(scope)` builds hyperbolic sine for a number, `Complex`, or `BigNumber`.
- The only dependency is `typed`.
- The created function is scalar and does not apply to matrices.

## Examples

### Basic Examples

```ts
const sinh = createSinh({ typed });
sinh(0.5); // => 0.5210953054937474
```

### Scope

```ts
const sinh = createSinh({ typed });
sinh(0); // => 0
```

### Properties and Relations

```ts
const sinh = createSinh({ typed });
sinh(1); // => 1.1752011936438014
```

## See Also

[`sinh`](../../../arithmetic/arith-dispatch/m-s/sinh.md), [`createCosh`](createCosh.md), [`createTanh`](createTanh.md), and [`createAsinh`](createAsinh.md).
