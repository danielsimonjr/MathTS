# tangentLine

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/algebra/utilities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/algebra/utilities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
tangentLine(f: (x: number) => number, x0: f64): [f64, f64]
```

**See Also:** [`combine`](../c-3/combine.md) · [`complexExpand`](../c-3/complexExpand.md) · [`element`](../e-1/element.md) · [`eliminate`](../e-1/eliminate.md) · [`fullSimplify`](../f-2/fullSimplify.md) · [`functionExpand`](../f-2/functionExpand.md) · [`normalForm`](../n-1/normalForm.md) · [`powerExpand`](../p-3/powerExpand.md)
<!-- END GENERATED -->

Tangent line of a function at a point, returned as a slope and intercept pair.

## Details

- `fn` — Function of one numeric argument.
- `x0` — Point of tangency.
- Returns `[m, b]` with the tangent `y = m*x + b`; the derivative is approximated numerically, so the values carry the accuracy of the difference scheme.

## Examples

### Basic Examples

```ts
tangentLine((x) => x * x, 3); // => [5.999999963535174, -8.999999890605523]
```

## See Also

`gradient` and [[`differences`](../d-1/differences.md)](../d-1/differences.md) in code style.
