# createCot

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-factories/circular/cot.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-factories/circular/cot.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createCot(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that creates the `cot` typed function.

## Details

- `createCot(scope)` builds cotangent, `1 / tan(x)`.
- Its dependencies are `typed` and `BigNumber`.
- The created function is scalar and does not apply to matrices.

## Examples

### Basic Examples

```ts
const cot = createCot({ typed, BigNumber });
cot(2); // => -0.45765755436028577
```

### Scope

```ts
const cot = createCot({ typed, BigNumber });
cot(1); // => 0.6420926159343306
```

### Properties and Relations

```ts
const cot = createCot({ typed, BigNumber });
cot(1) === 1 / Math.tan(1); // => true
```

## See Also

[`cot`](../../trig-dispatch/c-s/cot.md), [`createTan`](createTan.md), [`createSec`](createSec.md), and [`createAcot`](createAcot.md).
