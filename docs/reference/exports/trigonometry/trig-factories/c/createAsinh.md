# createAsinh

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-factories/inverse-hyperbolic/asinh.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-factories/inverse-hyperbolic/asinh.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createAsinh(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that creates the `asinh` typed function.

## Details

- `createAsinh(scope)` builds inverse hyperbolic sine for a number, `Complex`, or `BigNumber`.
- The only dependency is `typed`.
- The created function is scalar and does not apply to matrices.

## Examples

### Basic Examples

```ts
const asinh = createAsinh({ typed });
asinh(0.5); // => 0.48121182505960347
```

### Scope

```ts
const asinh = createAsinh({ typed });
asinh(0); // => 0
```

### Properties and Relations

```ts
const asinh = createAsinh({ typed });
asinh(1); // => 0.881373587019543
```

## See Also

[`asinh`](../../trig-dispatch/a/asinh.md), [`createSinh`](createSinh.md), [`createAcosh`](createAcosh.md), and [`createAtanh`](createAtanh.md).
