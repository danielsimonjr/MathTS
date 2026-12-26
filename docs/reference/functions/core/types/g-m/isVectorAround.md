# isVectorAround

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/covariance-propagation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/covariance-propagation.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
isVectorAround(value: unknown): value is VectorAroundValue
```

<!-- END GENERATED -->

Test whether a value is a `VectorAround` value.

## Details

- The guard reads the brand tag `isVectorAround === true`, which `VectorAround` attaches.
- Returns `false` for an `Around` value, a plain array of numbers, and non-objects without throwing.

## Examples

### Basic Examples

```ts
isVectorAround(VectorAround([1, 2], [0.1, 0.2])); // => true
```

### Scope

```ts
isVectorAround(Around(1, 0.1)); // => false
isVectorAround([1, 2]); // => false
```

## See Also

[`VectorAround`](../s-v/VectorAround.md), [`isAround`](isAround.md), and [`AroundReplace`](../a-f/AroundReplace.md).
