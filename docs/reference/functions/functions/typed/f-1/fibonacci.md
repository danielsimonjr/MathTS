# fibonacci

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/discrete/sequences.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/discrete/sequences.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
fibonacci(args_0: number): number
fibonacci(args_0: bigint): bigint
fibonacci(args_0: Fraction): Fraction
fibonacci(...args: unknown[]): number | bigint | Fraction
```

**See Also:** [`lucas`](../l-4/lucas.md)
<!-- END GENERATED -->

n-th Fibonacci number (F(1) = F(2) = 1).

## Details

- `n` — Integer index.

## Examples

### Basic Examples

```ts
fibonacci(10); // => 55
```

## See Also

[[`lucas`](../l-4/lucas.md)](../l-4/lucas.md) grows with the same recurrence.
