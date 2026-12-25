# discontPoints

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/function-properties/continuity.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/function-properties/continuity.ts)

**Surfaces:** functions export

**Usage**

```ts
discontPoints(expr: string, variable: string, interval?: readonly [IntervalEnd, IntervalEnd]): DiscontinuityPoint[]
```

**See Also:** [`isContinuous`](../i-2/isContinuous.md)
<!-- END GENERATED -->

The discontinuity points of an expression.

## Details

- `discontPoints(expr, x)` reports the points where the expression jumps: one record per point with the value `x`, its numeric `approx`, the one-sided `left` and `right` limits, and the `kind`.

## Examples

### Basic Examples

```ts
discontPoints('1/(x^2 - 1)', 'x'); // => [{ x: '-1', approx: -1, left: 'Infinity', right: '-Infinity', kind: 'infinite' }, { x: '1', approx: 1, left: '-Infinity', right: 'Infinity', kind: 'infinite' }]
```

## See Also

[`isContinuous`](../i-2/isContinuous.md), [`FunctionDomain`](../f-2/FunctionDomain.md), `limit.
