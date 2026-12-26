# createCosh

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-factories/hyperbolic/cosh.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-factories/hyperbolic/cosh.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createCosh(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that creates the `cosh` typed function.

## Details

- `createCosh(scope)` builds hyperbolic cosine for a number, `Complex`, or `BigNumber`.
- The only dependency is `typed`.
- The created function is scalar and does not apply to matrices.

## Examples

### Basic Examples

```ts
const cosh = createCosh({ typed });
cosh(0.5); // => 1.1276259652063807
```

### Scope

```ts
const cosh = createCosh({ typed });
cosh(0); // => 1
```

### Properties and Relations

```ts
const cosh = createCosh({ typed });
cosh(1); // => 1.5430806348152437
```

## See Also

[`cosh`](../../../arithmetic/arith-dispatch/a-l/cosh.md), [`createSinh`](createSinh.md), [`createTanh`](createTanh.md), and [`createAcosh`](createAcosh.md).
