# polydiv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/power-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/power-series.ts)

**Surfaces:** functions export

**Usage**

```ts
polydiv(c1: RealVectorInput, c2: RealVectorInput, options?: PolyDivOptions): PolyDivResult
```

**See Also:** [`conv`](../c-3/conv.md) · [`deconv`](../d-1/deconv.md) · [`polycompanion`](polycompanion.md) · [`polyint`](polyint.md) · [`polyline`](polyline.md) · [`polymulx`](polymulx.md) · [`polypow`](polypow.md) · [`polysub`](../p-3/polysub.md)
<!-- END GENERATED -->

Polynomial division with ascending or `{ order: 'descending' }` coefficients.

## Details

- `a`, `b` — Dividend and divisor, ascending by default.
- Returns `{ quotient, remainder }`.

## Examples

### Basic Examples

```ts
polydiv([1, 2, 1], [1, 1]); // => { quotient: [1, 1], remainder: [0] }
```

## See Also

[[`deconv`](../d-1/deconv.md)](../d-1/deconv.md) follows MATLAB ordering.
