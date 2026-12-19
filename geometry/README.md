# @danielsimonjr/mathts-geometry

Compute distances, hulls, triangulations, intersections and spatial transforms.

```ts node
import { distance2D, convexHull2D } from '@danielsimonjr/mathts-geometry';

distance2D([0, 0], [3, 4]); // 5
convexHull2D([
  [0, 0],
  [1, 0],
  [0, 1],
]); // counterclockwise vertices
```

Use the package root for native operations. The internal entry point supplies factory helpers to MathTS packages.
The compat package applies mathjs arithmetic and dispatch rules.
