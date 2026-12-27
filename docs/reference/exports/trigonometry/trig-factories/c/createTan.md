# createTan

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-factories/circular/tan.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-factories/circular/tan.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createTan(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that creates the `tan` typed function.

## Details

- `createTan(scope)` builds tangent for a number, `Complex`, `BigNumber`, or angle `Unit`.
- The only dependency is `typed`.
- The created function is scalar and does not apply to matrices.

## Examples

### Basic Examples

```ts
const tan = createTan({ typed });
tan(0.5); // => 0.5463024898437905
```

### Scope

```ts
const tan = createTan({ typed });
tan(Math.PI / 4); // => 0.9999999999999999
```

### Properties and Relations

```ts
const tan = createTan({ typed });
tan(0); // => 0
```

## See Also

[`tan`](../../trig-dispatch/t/tan.md), [`createSin`](createSin.md), [`createCos`](createCos.md), and [`createAtan`](createAtan.md).
