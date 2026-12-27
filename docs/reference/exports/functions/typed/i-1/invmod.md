# invmod

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/exact/counting.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/exact/counting.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
invmod(...args: unknown[]): unknown
```

**See Also:** [`bellNumbers`](../b-1/bellNumbers.md) · [`catalan`](../c-1/catalan.md) · [`composition`](../c-3/composition.md) · [`isPrime`](isPrime.md) · [`stirlingS2`](../s-2/stirlingS2.md)
<!-- END GENERATED -->

Multiplicative inverse of `a` modulo `b`.

## Details

- `a`, `b` — Integers; a non-integer throws.
- No inverse gives NaN for number arguments, and an exact `NaN` analogue for exact arguments.

## Examples

### Basic Examples

```ts
invmod(3, 7); // => 5
```

## See Also

[`chineseRemainder`](../c-2/chineseRemainder.md).
