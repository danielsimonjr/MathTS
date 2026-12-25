# polynomialRoot

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-13.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-13.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
polynomialRoot(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
polynomialRoot(...args: unknown[]): unknown
```

**See Also:** [`column`](../a-c/column.md) · [`cross`](../a-c/cross.md) · [`csChol`](../a-c/csChol.md) · [`csLu`](../a-c/csLu.md) · [`csSpsolve`](../a-c/csSpsolve.md) · [`diff`](../d-h/diff.md) · [`freqz`](../d-h/freqz.md) · [`indexFn`](../i-l/indexFn.md)
<!-- END GENERATED -->

Roots of a polynomial given by its scalar coefficients.

## Details

- `polynomialRoot(c0, c1, ...)` builds the polynomial from lowest to highest degree and returns the distinct roots as numbers or `Complex`. Trailing zero coefficients are trimmed before the solve.
- Currently linear, quadratic and cubic polynomials only, through the closed-form formulas; a polynomial without a non-zero non-constant coefficient throws `RangeError`.
- Verified roots: `polynomialRoot(2, 4)` is `[-0.5]`, and a complex pair keeps its two conjugate roots.

## Examples

### Basic Examples

```ts
polynomialRoot(2, 4); // => [-0.5]
const z = polynomialRoot(-20, 3, -2);
z[0].re; // => 0.75
z[0].im; // => -3.072051431861127
```

## See Also

[`substitute`](../s-t/substitute.md) evaluates a polynomial expression at a point, and the polynomial helpers of `functions/numeric` solve bigger degrees numerically.
