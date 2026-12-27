# inverseFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/scene-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/scene-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
inverseFunction(fn: LinearFractionalTransformObject): LinearFractionalTransformObject
inverseFunction(fn: (x: number) => number, opts?: InverseFunctionOptions): (y: number) => number
```

**See Also:** [`annotation`](../a-b/annotation.md) · [`geometricAssertion`](../g-h/geometricAssertion.md) · [`geometricSolveValues`](../g-h/geometricSolveValues.md) · [`geometricStep`](../g-h/geometricStep.md) · [`geometricTest`](../g-h/geometricTest.md) · [`geometricTransformation`](../g-h/geometricTransformation.md) · [`linearFractionalTransform`](linearFractionalTransform.md)
<!-- END GENERATED -->

Inverse of an LFT or a numeric function (Mathematica `InverseFunction` parity).

## Details

- An LFT (from `linearFractionalTransform`) inverts exactly through its matrix inverse.
- A numeric `f: (x) => number` inverts numerically: Brent's method on `g(x) = f(x) - y` with an auto-expanded or `opts.domain` bracket.
- The root-finder returns one root inside the bracket; a monotone `f` on the bracket picks that bracket's unique root.

## Examples

### Basic Examples

```ts
const lft = linearFractionalTransform([
  [2, 0, 1],
  [0, 2, 0],
  [0, 0, 1],
]);
inverseFunction(lft).apply([3, 3]); // => [1, 1.5]
```

### Scope

```ts
inverseFunction((x) => x * x, { domain: [1, 4] })(9); // => 3
```

## See Also

[`linearFractionalTransform`](linearFractionalTransform.md), [`geometricTransformation`](../g-h/geometricTransformation.md), and [`transformationFunction`](../t-y/transformationFunction.md).
