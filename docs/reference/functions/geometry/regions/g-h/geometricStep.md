# geometricStep

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/scene-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/scene-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
geometricStep(state: GeometricSceneState, construction: GeometricConstructionSpec | ((state: GeometricSceneState) => GeometricSceneState), description?: string): GeometricStepObject
```

**See Also:** [`annotation`](../a-b/annotation.md) · [`geometricAssertion`](geometricAssertion.md) · [`geometricSolveValues`](geometricSolveValues.md) · [`geometricTest`](geometricTest.md) · [`geometricTransformation`](geometricTransformation.md) · [`inverseFunction`](../i-l/inverseFunction.md) · [`linearFractionalTransform`](../i-l/linearFractionalTransform.md)
<!-- END GENERATED -->

Immutable step of a geometric construction (Mathematica `GeometricStep` parity).

## Details

- The state object carries a `points` record; the construction is a declarative spec or a `(state) => state` transformer.
- The step is frozen with its optional human-readable `description`; `.apply()` produces the resulting state without mutating the input.
- Chain steps to build a construction history.

## Examples

### Basic Examples

```ts
const st = geometricStep(
  { points: { a: [0, 0] } },
  (state) => ({ points: { ...state.points, b: [1, 0] } }),
  'add b'
);
st.description; // => "add b"
```

### Scope

```ts
const st = geometricStep(
  { points: { a: [0, 0] } },
  (state) => ({ points: { ...state.points, b: [1, 0] } }),
  'add b'
);
st.apply().points.b; // => [1, 0]
```

## See Also

[`GeometricScene`](GeometricScene.md), [`geometricSolveValues`](geometricSolveValues.md), and [`geometricTest`](geometricTest.md).
