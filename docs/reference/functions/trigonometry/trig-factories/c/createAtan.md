# createAtan

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-factories/inverse-circular/atan.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-factories/inverse-circular/atan.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createAtan(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that creates the `atan` typed function.

## Details

- `createAtan(scope)` builds inverse tangent for a number, `Complex`, or `BigNumber`.
- The only dependency is `typed`.
- The created function is scalar and does not apply to matrices.

## Examples

### Basic Examples

```ts
const atan = createAtan({ typed });
atan(0.5); // => 0.4636476090008061
```

### Scope

```ts
const atan = createAtan({ typed });
atan(2); // => 1.1071487177940904
```

### Properties and Relations

```ts
const atan = createAtan({ typed });
atan(0); // => 0
```

## See Also

[`atan`](../../trig-dispatch/a/atan.md), [`createTan`](createTan.md), [`createAtan2`](createAtan2.md), and [`createAsin`](createAsin.md).
