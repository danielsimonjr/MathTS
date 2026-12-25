# lucas

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/discrete/sequences.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/discrete/sequences.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
lucas(args_0: number): number
lucas(args_0: bigint): bigint
lucas(args_0: Fraction): Fraction
lucas(...args: unknown[]): number | bigint | Fraction
```

**See Also:** [`fibonacci`](../f-1/fibonacci.md)
<!-- END GENERATED -->

n-th Lucas number (L(1) = 1, L(2) = 3).

## Details

- `n` — Integer index.

## Examples

### Basic Examples

```ts
lucas(10); // => 123
```

## See Also

[[`fibonacci`](../f-1/fibonacci.md)](../f-1/fibonacci.md) shares the recurrence.
