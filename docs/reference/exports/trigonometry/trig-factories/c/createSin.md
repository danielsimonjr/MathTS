# createSin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-factories/circular/sin.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-factories/circular/sin.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createSin(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that creates the `sin` typed function.

## Details

- `createSin(scope)` builds sine for a number, `Complex`, `BigNumber`, or angle `Unit`.
- The only dependency is `typed`.
- The created function is scalar and does not apply to matrices; an angle unit is converted to radians first.

## Examples

### Basic Examples

```ts
const sin = createSin({ typed });
sin(0.5); // => 0.479425538604203
```

### Scope

```ts
const sin = createSin({ typed });
sin(Math.PI / 2); // => 1
```

### Properties and Relations

```ts
const sin = createSin({ typed });
sin(0); // => 0
```

## See Also

[`sin`](../../trig-dispatch/c-s/sin.md), [`createCos`](createCos.md), [`createTan`](createTan.md), and [`createAsin`](createAsin.md).
