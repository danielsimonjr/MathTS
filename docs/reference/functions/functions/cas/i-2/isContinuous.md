# isContinuous

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/function-properties/continuity.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/function-properties/continuity.ts)

**Surfaces:** functions export

**Usage**

```ts
isContinuous(expr: string, variable: string, where?: readonly [IntervalEnd, IntervalEnd] | IntervalEnd): boolean
```

**See Also:** [`discontPoints`](../d-2/discontPoints.md)
<!-- END GENERATED -->

Whether a function is continuous at a point.

## Details

- `isContinuous(expr, x, where?)` decides continuity at every point of the domain, at an interval `[a, b]`, or at one of the ends `['left', 'right']`.

## Examples

### Basic Examples

```ts
isContinuous('x^2', 'x'); // => true
```

### See Also

`[functionContinuous](../f-2/functionContinuous.md)`, `[discontPoints](../d-2/discontPoints.md)`, `[functionDiscontinuities](../f-2/functionDiscontinuities.md)`
