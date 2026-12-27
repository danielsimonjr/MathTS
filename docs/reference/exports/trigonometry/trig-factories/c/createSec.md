# createSec

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-factories/circular/sec.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-factories/circular/sec.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createSec(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that creates the `sec` typed function.

## Details

- `createSec(scope)` builds secant, `1 / cos(x)`.
- Its dependencies are `typed` and `BigNumber`.
- The created function is scalar and does not apply to matrices.

## Examples

### Basic Examples

```ts
const sec = createSec({ typed, BigNumber });
sec(2); // => -2.402997961722381
```

### Scope

```ts
const sec = createSec({ typed, BigNumber });
sec(1); // => 1.8508157176809255
```

### Properties and Relations

```ts
const sec = createSec({ typed, BigNumber });
sec(1) === 1 / Math.cos(1); // => true
```

## See Also

[`sec`](../../trig-dispatch/c-s/sec.md), [`createCos`](createCos.md), [`createCsc`](createCsc.md), and [`createAsec`](createAsec.md).
