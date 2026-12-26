# createAcot

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-factories/inverse-circular/acot.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-factories/inverse-circular/acot.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createAcot(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that creates the `acot` typed function.

## Details

- `createAcot(scope)` builds inverse cotangent, `atan(1/x)`.
- Its dependencies are `typed` and `BigNumber`.
- The created function is scalar and does not apply to matrices.

## Examples

### Basic Examples

```ts
const acot = createAcot({ typed, BigNumber });
acot(0.5); // => 1.1071487177940904
acot(2); // => 0.4636476090008061
```

### Scope

```ts
const acot = createAcot({ typed, BigNumber });
acot(1); // => 0.7853981633974483
```

### Properties and Relations

```ts
const acot = createAcot({ typed, BigNumber });
acot(1) === Math.PI / 4; // => true
```

## See Also

[`acot`](../../trig-dispatch/a/acot.md), [`createCot`](createCot.md), [`createAtan`](createAtan.md), and [`createAcsc`](createAcsc.md).
