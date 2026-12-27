# createCos

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-factories/circular/cos.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-factories/circular/cos.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createCos(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that creates the `cos` typed function.

## Details

- `createCos(scope)` builds cosine for a number, `Complex`, `BigNumber`, or angle `Unit`.
- The only dependency is `typed`.
- The created function is scalar and does not apply to matrices; an angle unit is converted to radians first.

## Examples

### Basic Examples

```ts
const cos = createCos({ typed });
cos(2); // => -0.4161468365471424
```

### Scope

```ts
const cos = createCos({ typed });
cos(Math.PI / 3); // => 0.5000000000000001
```

### Properties and Relations

```ts
const cos = createCos({ typed });
cos(0); // => 1
```

## See Also

[`cos`](../../trig-dispatch/c-s/cos.md), [`createSin`](createSin.md), [`createTan`](createTan.md), and [`createAcos`](createAcos.md).
