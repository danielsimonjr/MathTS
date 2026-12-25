# bracket

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/line-search.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/line-search.ts)

**Surfaces:** functions export

**Usage**

```ts
bracket(f: (x: number) => number, xa = 0.0, xb = 1.0, opts: BracketOptions = {}): BracketResult
```

**See Also:** [`checkGrad`](../c-1/checkGrad.md) · [`checkGradients`](../c-1/checkGradients.md) · [`lineSearch`](../l-1/lineSearch.md)
<!-- END GENERATED -->

Brackets a local minimum of a scalar objective before a line search (Mathematica-style).

## Details

- `bracket(f, xa, xb)` steps downhill from the interval `(xa, xb)`, first by golden-ratio extrapolation and then by parabolic extrapolation, and stops at the first triple `xa < xb < xc` with `fb <= fa` and `fb <= fc`. The return value carries the endpoint values `fa`, `fb`, `fc` and the objective evaluation count `funcCalls`.
- When `f(xa) < f(xb)` the starting points swap, so the search always runs downhill. A parabolic step that would grow the bracket by more than `growLimit` (default `110`) is capped, and the search stops with a `RangeError` after `maxiter` (default `1000`) iterations without bracketing a minimum. The defaults match `scipy.optimize.bracket`.
- A `bracket` result is the input triple that a descent-direction line search needs: [`lineSearch`](../l-1/lineSearch.md) takes a starting point and a search direction, and a bracket of the minimum along that direction is where the zoom phase looks.

## Examples

### Basic Examples

Bracket the minimum of `(x - 2)**2` from the default interval `(0, 1)`:

```ts
bracket((x) => (x - 2) ** 2); // => {"xa":1,"xb":1.9999999999999998,"xc":2.6180339999999998,"fa":1,"fb":4.930380657631324e-32,"fc":0.3819660251559997,"funcCalls":4}
```

Start from an explicit interval `(0, 0.5)` and bracket the same minimum:

```ts
bracket((x) => (x - 2) ** 2, 0, 0.5); // => {"xa":1.3090169999999999,"xb":1.9999999999999998,"xc":3.1180339874219998,"fa":0.4774575062890002,"fb":4.930380657631324e-32,"fc":1.2499999970307363,"funcCalls":5}
```

Bracket a minimum to the left of the starting interval, `Math.exp` over `(0, 1)`:

```ts
bracket(Math.exp, 0, 1).xc; // => -1361.3828071227206
```

## See Also

[`lineSearch`](../l-1/lineSearch.md) uses the starting triple a bracket produces; [`checkGrad`](../c-1/checkGrad.md) and [`checkGradients`](../c-1/checkGradients.md) validate the gradient that decides the search direction to bracket along.
