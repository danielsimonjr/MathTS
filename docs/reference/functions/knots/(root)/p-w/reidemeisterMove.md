# reidemeisterMove

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-knots`](https://github.com/danielsimonjr/MathTS/blob/main/knots/README.md)

**Source:** [`knots/src/moves.ts`](https://github.com/danielsimonjr/MathTS/blob/main/knots/src/moves.ts)

**Surfaces:** package root

**Usage**

```ts
reidemeisterMove(diagram: PlanarDiagram, crossings: readonly number[]): PlanarDiagram
```

<!-- END GENERATED -->

Remove a kink or a cancelling bigon, or slide a strand over a triangle.

## Details

Select one, two or three distinct one-based crossing numbers on the boundary of a face. The first admissible face in half-edge order is used. The operation throws when the crossing pattern prevents the requested move.

## Examples

### Basic Examples

```ts
reidemeisterMove({ crossings: [[-1, -2, 2, 1]] }, [1]).circles; // => 1
```

### Properties and Relations

Removing a kink preserves unrelated isolated circles.

```ts
const split = { crossings: [[-1, -2, 2, 1]], circles: 1 };
reidemeisterMove(split, [1]).circles; // => 2
```

## See Also

[`insertReidemeisterI`](../a-m/insertReidemeisterI.md) · [`insertReidemeisterII`](../a-m/insertReidemeisterII.md)
