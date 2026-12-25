# poly1d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/poly1d.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/poly1d.ts)

**Surfaces:** functions export

**Usage**

```ts
poly1d(cOrR: Poly1d | RealVectorInput, r = false, variable = 'x'): Poly1d
```

<!-- END GENERATED -->

One-dimensional polynomial object holding ascending coefficients and its variable.

## Details

- [`coeffs`](../../cas/c-1/coeffs.md) — Ascending coefficient array.
- The result carries `.coeffs` and `.variable`; [`poly1d`](poly1d.md) instances evaluate and derive.

## Examples

### Basic Examples

```ts
poly1d([1, 2]).coeffs; // => [1, 2]
```

## See Also

[[`polyfit`](polyFit.md)](polyFit.md) builds coefficients directly.
