# compareText

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/relational.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/relational.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
compareText(args_0: string, args_1: string): number
compareText(...args: unknown[]): unknown
```

**See Also:** [`compareNatural`](compareNatural.md) · [`compareUnits`](compareUnits.md) · [`deepEqual`](../d-1/deepEqual.md) · [`equalScalar`](../e-1/equalScalar.md) · [`equalText`](../e-1/equalText.md) · [`unequal`](../u-v/unequal.md)
<!-- END GENERATED -->

Three-way comparison of string values.

## Details

- `a`, `b` — Strings; the result is `-1`, `0`, or `1`.

## Examples

### Basic Examples

```ts
compareText('a', 'b'); // => -1
compareText('a', 'a'); // => 0
```

## See Also

[`compareNatural`](compareNatural.md).
