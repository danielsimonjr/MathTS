# catalan

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/exact/counting.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/exact/counting.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
catalan(args_0: number): number
catalan(...args: unknown[]): unknown
```

**See Also:** [`bellNumbers`](../b-1/bellNumbers.md) · [`composition`](../c-3/composition.md) · [`invmod`](../i-1/invmod.md) · [`isPrime`](../i-1/isPrime.md) · [`stirlingS2`](../s-2/stirlingS2.md)
<!-- END GENERATED -->

Catalan numbers C(n).

## Details

- `n` — Integer.
- A number argument returns the correctly rounded double of the exact value; a bigint argument returns the exact bigint via `C(i) = C(i-1)*(4i-2)/(i+1)`.

## Examples

### Basic Examples

```ts
catalan(5); // => 42
```

## See Also

[[`composition`](../c-3/composition.md)](../c-3/composition.md) counts ordered decompositions.
