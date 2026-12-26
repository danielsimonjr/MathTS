# newtonCotes

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/quadrature/fixed-and-cotes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/quadrature/fixed-and-cotes.ts)

**Surfaces:** functions export

**Usage**

```ts
newtonCotes(rn: number | readonly number[], equal: boolean | number = false): NewtonCotesResult
```

**See Also:** [`fixedQuad`](../f-1/fixedQuad.md)
<!-- END GENERATED -->

Newton-Cotes weights over an interval.

## Details

- `newtonCotes(a, b, opts)` returns `{ weights, errorCoeff }` for the order-`rn` closed Newton-Cotes rule between `a` and `b` with `opts.rn` (default `2`); `weights[i]` accompanies the equispaced node `a + (b - a) * i / rn`.
- The error coefficient lets a caller estimate the rule's truncation term; the weights sum exactly to `b - a`.
- The integer order must be at least 1.

## Examples

### Basic Examples

The 4-node rule on `[2, 6]` — the 3/8 Simpson set:

```ts
newtonCotes(2, 6, { rn: 4 }); // => { weights: [0.3333333333333333, 1.3333333333333333, 0.3333333333333333], errorCoeff: -0.011111111111111112 }
```

## See Also

[`cumulativeSimpson`](../c-2/cumulativeSimpson.md) applies the Simpson weights cumulatively, and [`romb`](../r-1/romb.md) refines on samples.
