# createCsc

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-factories/circular/csc.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-factories/circular/csc.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createCsc(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that creates the `csc` typed function.

## Details

- `createCsc(scope)` builds cosecant, `1 / sin(x)`.
- Its dependencies are `typed` and `BigNumber`.
- The created function is scalar and does not apply to matrices.

## Examples

### Basic Examples

```ts
const csc = createCsc({ typed, BigNumber });
csc(2); // => 1.0997501702946164
```

### Scope

```ts
const csc = createCsc({ typed, BigNumber });
csc(1); // => 1.1883951057781212
```

### Properties and Relations

```ts
const csc = createCsc({ typed, BigNumber });
csc(1) === 1 / Math.sin(1); // => true
```

## See Also

[`csc`](../../trig-dispatch/c-s/csc.md), [`createSin`](createSin.md), [`createSec`](createSec.md), and [`createAcsc`](createAcsc.md).
